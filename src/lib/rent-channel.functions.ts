import { createServerFn } from "@tanstack/react-start";
import type Stripe from "stripe";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  clampChannel,
  isChannelLive,
  liveRentEntitlement,
  WISH_ENTITLEMENT,
  slugify,
  validSlug,
  type ChannelSettings,
  type Entitlement,
} from "@/lib/rent-entitlements";
import {
  FOUNDING_RENT_SLOTS,
  normalisePlan,
  RENT_PRICE_IDS,
  type RentPlan,
} from "@/lib/rent-checkout";
import type { StripeEnv } from "@/lib/stripe.server";
import { signOwnedLogo } from "./rent-logo";
import { assertReturnUrl } from "@/lib/safe-url";
import { checkedCheckoutCount, checkedCheckoutValue } from "@/lib/checkout-lookup";
import { reportCheckoutKey } from "@/lib/report-checkout-key";
import {
  createVerifiedBillingPortal,
  resolveCheckoutCustomer,
  verifyCheckoutCustomer,
} from "@/lib/checkout-customer";
import {
  buildRentParameters,
  verifyRentCheckoutPrices,
} from "@/lib/commercial-checkout-parameters-candidate";

export type ChannelStatus = "draft" | "pending" | "active" | "paused";
export interface PublicChannel extends ChannelSettings {
  live: boolean;
  preview?: boolean;
}

const LOGO_BUCKET = "rent-logos";
const envOk = (e: unknown): e is StripeEnv => e === "sandbox" || e === "live";

/** Uploaded logos are stored as "storage:<uid>/<file>" and served as a signed link. */
async function signLogo(
  sb: {
    storage: {
      from: (b: string) => {
        createSignedUrl: (p: string, s: number) => Promise<{ data: { signedUrl: string } | null }>;
      };
    };
  },
  v: string | null,
  ownerId: string,
): Promise<string | null> {
  return signOwnedLogo(v, ownerId, async (path) => {
    const { data } = await sb.storage.from(LOGO_BUCKET).createSignedUrl(path, 3600);
    return data?.signedUrl ?? null;
  });
}

/** The signed-in customer's channel, entitlement, billing state and admin flag. */
export const getMyChannel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: ch }, { data: ent }, { data: isAdmin }] = await Promise.all([
      supabase.from("rent_channels").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("rent_entitlements").select("*").eq("user_id", userId).maybeSingle(),
      supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    ]);
    const e = liveRentEntitlement(ent);
    const channel = ch
      ? {
          ...(ch as unknown as ChannelSettings),
          status: ch.status as ChannelStatus,
          logo_preview: await signLogo(supabase as never, ch.logo_url, userId),
        }
      : null;
    return {
      channel,
      entitlement: e,
      live: isChannelLive(e, new Date()),
      isAdmin: !!isAdmin,
      billing: ent
        ? {
            source: ent.source,
            status: ent.sub_status,
            cancelAtPeriodEnd: ent.cancel_at_period_end,
            hasStripe: !!ent.stripe_customer_id,
            environment: ent.environment,
          }
        : null,
    };
  });

export const checkSlug = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { slug: string }) => ({ slug: slugify(String(d?.slug ?? "")) }))
  .handler(async ({ data, context }) => {
    if (!validSlug(data.slug))
      return { slug: data.slug, ok: false, reason: "Use 3–40 letters, numbers or dashes" };
    const { data: free } = await context.supabase.rpc("rent_slug_available", { _slug: data.slug });
    return { slug: data.slug, ok: !!free, reason: free ? "Available" : "Already taken" };
  });

export const saveMyChannel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ChannelSettings) => {
    if (!d || typeof d.display_name !== "string" || !Array.isArray(d.countries))
      throw new Error("Invalid settings");
    const slug = slugify(d.slug || d.display_name);
    if (!validSlug(slug))
      throw new Error("Choose a web address of 3–40 letters, numbers or dashes");
    return { ...d, slug };
  })
  .handler(async ({ data, context }): Promise<{ ok: true; slug: string } | { error: string }> => {
    const { supabase, userId } = context;
    // Store the customer's wishes; the live stream is clamped to what they've paid for on every read.
    const s = clampChannel(data, WISH_ENTITLEMENT, userId);
    const { error } = await supabase
      .from("rent_channels")
      .upsert({ ...s, user_id: userId }, { onConflict: "user_id" });
    if (error)
      return {
        error:
          error.code === "23505"
            ? "That web address is taken — try another."
            : "Could not save your channel.",
      };
    return { ok: true, slug: s.slug };
  });

/** Owner asks for their channel to be switched on (draft/paused -> pending). */
export const requestActivation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("rent_channels")
      .update({ status: "pending", requested_at: new Date().toISOString() })
      .eq("user_id", context.userId)
      .in("status", ["draft", "paused"]);
    return error ? { error: "Could not send request" } : { ok: true };
  });

/** Public, safe view of a channel. Owners (and admins) may pass preview to see it before it is live. */
export const getPublicChannel = createServerFn({ method: "POST" })
  .inputValidator((d: { slug: string }) => {
    if (typeof d?.slug !== "string" || !validSlug(d.slug)) throw new Error("Invalid channel");
    return d;
  })
  .handler(async ({ data }): Promise<PublicChannel | null> => {
    // The legacy public RPC does not distinguish sandbox and live entitlements.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: channel, error } = await supabaseAdmin
      .from("rent_channels")
      .select(
        "user_id,slug,display_name,logo_url,accent,presented_by,layout,countries,all_countries,presenter,show_sponsor_box",
      )
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) throw new Error("Channel lookup failed");
    if (!channel) return null;
    const { data: ent, error: entitlementError } = await supabaseAdmin
      .from("rent_entitlements")
      .select(
        "source,environment,active,expires_at,max_countries,all_countries,ai_presenter,no_sponsor_box",
      )
      .eq("user_id", channel.user_id)
      .maybeSingle();
    if (entitlementError) throw new Error("Channel entitlement lookup failed");
    const e = liveRentEntitlement(ent);
    if (!isChannelLive(e, new Date())) return null;
    const s = clampChannel(channel as unknown as ChannelSettings, e, channel.user_id);
    // Logos are private; sign only this channel's own logo server-side.
    return {
      ...s,
      logo_url: await signLogo(supabaseAdmin as never, s.logo_url, channel.user_id),
      live: true,
    };
  });

/** Owner/admin preview of a channel that is not live yet. Checked through the caller's session. */
export const getPreviewChannel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { slug: string }) => {
    if (typeof d?.slug !== "string" || !validSlug(d.slug)) throw new Error("Invalid channel");
    return d;
  })
  .handler(async ({ data, context }): Promise<PublicChannel | null> => {
    const { data: ch } = await context.supabase
      .from("rent_channels")
      .select("*")
      .eq("slug", data.slug)
      .maybeSingle();
    if (!ch) return null; // RLS: only the owner or an admin can read it
    const { data: ent } = await context.supabase
      .from("rent_entitlements")
      .select("*")
      .eq("user_id", ch.user_id)
      .maybeSingle();
    const e = liveRentEntitlement(ent);
    const s = clampChannel(ch as unknown as ChannelSettings, WISH_ENTITLEMENT, ch.user_id);
    return {
      ...s,
      logo_url: await signLogo(context.supabase as never, s.logo_url, ch.user_id),
      live: isChannelLive(e, new Date()),
      preview: true,
    };
  });

/** Admin: every channel with owner email, status and entitlement. */
export const adminListChannels = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const [{ data: chans }, { data: ents }] = await Promise.all([
      context.supabase.rpc("admin_rent_channels"),
      context.supabase.from("rent_entitlements").select("*"),
    ]);
    return (chans ?? []).map((c) => {
      const raw = ents?.find((e) => e.user_id === c.user_id);
      return { ...c, source: raw?.source ?? null, entitlement: liveRentEntitlement(raw) };
    });
  });

/** Admin: approve (active) or pause a channel, optionally changing its features. Manual grants mark the row 'manual'. */
export const adminSetEntitlement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; status?: ChannelStatus } & Entitlement) => {
    if (!/^[0-9a-f-]{36}$/.test(d.userId)) throw new Error("Invalid user");
    const n = Math.round(Number(d.max_countries));
    if (!(n >= 1 && n <= 300)) throw new Error("Invalid country count");
    if (d.status && !["active", "paused"].includes(d.status)) throw new Error("Invalid status");
    return { ...d, max_countries: n };
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const active = data.status ? data.status === "active" : !!data.active;
    const { error } = await context.supabase.from("rent_entitlements").upsert({
      user_id: data.userId,
      active,
      max_countries: data.max_countries,
      all_countries: !!data.all_countries,
      ai_presenter: !!data.ai_presenter,
      no_sponsor_box: !!data.no_sponsor_box,
      expires_at: data.expires_at || null,
      source: "manual",
      updated_at: new Date().toISOString(),
    });
    if (error) return { error: "Could not save" };
    await context.supabase
      .from("rent_channels")
      .update({ status: active ? "active" : "paused" })
      .eq("user_id", data.userId);
    return { ok: true };
  });

/** Monthly rented-stream subscription built from the plan choices. */
export const createRentCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: { plan: RentPlan; returnUrl: string; environment: StripeEnv; attemptId?: string }) => {
      if (!envOk(d.environment)) throw new Error("Invalid environment");
      if (d.attemptId !== undefined && typeof d.attemptId !== "string") {
        throw new Error("Invalid checkout attempt");
      }
      return { ...d, returnUrl: assertReturnUrl(d.returnUrl), plan: normalisePlan(d.plan) };
    },
  )
  .handler(async ({ data, context }): Promise<{ clientSecret: string } | { error: string }> => {
    // Sandbox webhook fulfillment is blocked until scoped entitlement storage is accepted.
    if (data.environment === "sandbox") return { error: "Sandbox stream checkout is unavailable." };
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    try {
      const idempotencyKey =
        data.attemptId === undefined
          ? undefined
          : reportCheckoutKey(context.userId, data.environment, data.attemptId, "rent");
      const entitlementResult = await context.supabase
        .from("rent_entitlements")
        .select("sub_status,stripe_subscription_id,environment")
        .eq("user_id", context.userId)
        .maybeSingle();
      const ent = checkedCheckoutValue(entitlementResult);
      if (ent) {
        if (
          ent.stripe_subscription_id &&
          ent.environment === data.environment &&
          ["active", "trialing", "past_due"].includes(ent.sub_status ?? "")
        ) {
          return { error: "You already have a stream plan — use Manage billing to change it." };
        }
        // The legacy webhook cannot safely replace an existing entitlement identity.
        return {
          error: "Your existing stream entitlement requires reconciliation before checkout.",
        };
      }
      const channelResult = await context.supabase
        .from("rent_channels")
        .select("slug")
        .eq("user_id", context.userId)
        .maybeSingle();
      const ch = checkedCheckoutValue(channelResult);
      if (!ch) return { error: "Save your channel first." };

      const stripe = createStripeClient(data.environment);
      const prices = await stripe.prices.list({ lookup_keys: RENT_PRICE_IDS, limit: 10 });
      if (prices.has_more) return { error: "Stream prices require reconciliation." };
      const verifiedPrices = prices.data.map((price) => {
        if (
          price.livemode !== (data.environment === "live") ||
          !price.lookup_key ||
          price.unit_amount === null ||
          !price.recurring
        ) {
          throw new Error("Stream price requires reconciliation");
        }
        return {
          id: price.id,
          lookupKey: price.lookup_key,
          currency: price.currency,
          amount: price.unit_amount,
          active: price.active,
          interval: price.recurring.interval,
          intervalCount: price.recurring.interval_count,
        };
      });
      verifyRentCheckoutPrices(data.plan, verifiedPrices);

      // Founding offer: 25% off for the first ten rented streams.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const countResult = await supabaseAdmin
        .from("rent_entitlements")
        .select("user_id", { count: "exact", head: true })
        .eq("source", "stripe")
        .eq("environment", data.environment);
      let discounts: { coupon: string }[] | undefined;
      if (checkedCheckoutCount(countResult) < FOUNDING_RENT_SLOTS) {
        const id = "rent_founding_25";
        try {
          await stripe.coupons.retrieve(id);
        } catch {
          await stripe.coupons.create({
            id,
            percent_off: 25,
            duration: "forever",
            name: "Founding streamer — 25% off",
          });
        }
        discounts = [{ coupon: id }];
      }

      const { data: u } = await context.supabase.auth.getUser();
      const customer = await resolveCheckoutCustomer(
        stripe,
        context.userId,
        u.user?.email ?? undefined,
      );
      const identity = await verifyCheckoutCustomer(
        stripe,
        context.userId,
        customer,
        data.environment,
      );
      const params = buildRentParameters(
        data.plan,
        data.returnUrl,
        {
          userId: context.userId,
          customerId: customer,
          environment: data.environment,
          existingStatus: null,
          ...identity,
        },
        { ownerId: context.userId, slug: ch.slug },
        verifiedPrices,
        false,
      );
      // Preserve the legacy offer separately; its count is not a durable allocation.
      const session = await stripe.checkout.sessions.create(
        {
          ...params,
          ...(discounts && { discounts }),
        } as unknown as Stripe.Checkout.SessionCreateParams,
        idempotencyKey ? { idempotencyKey } : undefined,
      );
      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

export const createRentPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { returnUrl: string; environment: StripeEnv }) => {
    if (!envOk(d.environment)) throw new Error("Invalid environment");
    return { ...d, returnUrl: assertReturnUrl(d.returnUrl) };
  })
  .handler(async ({ data, context }): Promise<{ url: string } | { error: string }> => {
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    const { data: ent } = await context.supabase
      .from("rent_entitlements")
      .select("stripe_customer_id,environment")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!ent?.stripe_customer_id || ent.environment !== data.environment)
      return { error: "No stream plan found" };
    try {
      const portal = await createVerifiedBillingPortal(
        createStripeClient(data.environment),
        context.userId,
        ent.stripe_customer_id,
        data.environment,
        data.returnUrl,
      );
      return { url: portal.url };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });
