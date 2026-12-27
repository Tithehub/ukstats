import { UPLOAD_ONLY_MESSAGE } from "@/lib/banner-link";
import { normaliseRegions, PLACE_CODES } from "@/lib/sponsor-regions";
import { COUNTRIES } from "@/lib/countries";
import { createServerFn } from "@tanstack/react-start";
import type Stripe from "stripe";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isQuoteState } from "@/lib/quote";
import { type StripeEnv, createStripeClient, getStripeErrorMessage } from "@/lib/stripe.server";
import { SPONSOR_PRICE_IDS, SPONSOR_SLOT_CAPS, slotFull } from "@/lib/sponsor-plans";
import { BANNER_BUCKET, BANNER_URL_SECONDS, isOwnBannerPath } from "@/lib/banner-paths";
import { fundingPaymentError } from "@/lib/funding-policy";
import { assertReturnUrl } from "@/lib/safe-url";
import { checkedCheckoutCount, checkedCheckoutValue } from "@/lib/checkout-lookup";
import { reportCheckoutKey } from "@/lib/report-checkout-key";
import {
  createVerifiedBillingPortal,
  resolveCheckoutCustomer,
  verifyCheckoutCustomer,
} from "@/lib/checkout-customer";
import {
  buildSponsorParameters,
  verifySponsorCheckoutPrice,
} from "@/lib/commercial-checkout-parameters-candidate";
import {
  assertAdmin,
  saveSponsorDetailsImpl,
  setSponsorApprovalImpl,
} from "@/lib/sponsor-review.server";

const envOk = (e: unknown): e is StripeEnv => e === "sandbox" || e === "live";

export const createSponsorCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: { priceId: string; returnUrl: string; environment: StripeEnv; attemptId?: string }) => {
      if (!(SPONSOR_PRICE_IDS as readonly string[]).includes(d.priceId))
        throw new Error("Invalid plan");
      if (!envOk(d.environment)) throw new Error("Invalid environment");
      if (d.attemptId !== undefined && typeof d.attemptId !== "string") {
        throw new Error("Invalid checkout attempt");
      }
      return { ...d, returnUrl: assertReturnUrl(d.returnUrl) };
    },
  )
  .handler(async ({ data, context }): Promise<{ clientSecret: string } | { error: string }> => {
    const paused = fundingPaymentError();
    if (paused) return { error: paused };
    try {
      const idempotencyKey =
        data.attemptId === undefined
          ? undefined
          : reportCheckoutKey(context.userId, data.environment, data.attemptId, "sponsor");
      const existingResult = await context.supabase
        .from("subscriptions")
        .select("status,current_period_end")
        .eq("user_id", context.userId)
        .eq("environment", data.environment)
        .in("status", ["active", "trialing", "past_due"]);
      const existing = checkedCheckoutValue(existingResult);
      if (existing && existing.length)
        return { error: "You already have an active plan — use Manage subscription to change it." };
      if (SPONSOR_SLOT_CAPS[data.priceId] != null) {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const countResult = await supabaseAdmin
          .from("subscriptions")
          .select("id", { count: "exact", head: true })
          .eq("price_id", data.priceId)
          .eq("environment", data.environment)
          .in("status", ["active", "trialing", "past_due"]);
        if (slotFull(data.priceId, checkedCheckoutCount(countResult)))
          return {
            error: "All slots for this plan are taken. Please choose another plan or contact us.",
          };
      }

      const { data: u } = await context.supabase.auth.getUser();
      const stripe = createStripeClient(data.environment);
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId], limit: 2 });
      const price = prices.data[0];
      if (
        prices.has_more ||
        prices.data.length !== 1 ||
        !price ||
        price.livemode !== (data.environment === "live") ||
        !price.lookup_key ||
        price.unit_amount === null ||
        !price.recurring
      ) {
        return { error: "Sponsorship price requires reconciliation." };
      }
      const verifiedPrice = {
        id: price.id,
        lookupKey: price.lookup_key,
        currency: price.currency,
        amount: price.unit_amount,
        active: price.active,
        interval: price.recurring.interval,
        intervalCount: price.recurring.interval_count,
      };
      verifySponsorCheckoutPrice(data.priceId, verifiedPrice);
      const customerId = await resolveCheckoutCustomer(
        stripe,
        context.userId,
        u.user?.email ?? undefined,
      );
      const identity = await verifyCheckoutCustomer(
        stripe,
        context.userId,
        customerId,
        data.environment,
      );
      const params = buildSponsorParameters(
        data.priceId,
        data.returnUrl,
        {
          userId: context.userId,
          customerId,
          environment: data.environment,
          existingStatus: null,
          ...identity,
        },
        verifiedPrice,
      );
      const session = await stripe.checkout.sessions.create(
        params as unknown as Stripe.Checkout.SessionCreateParams,
        idempotencyKey ? { idempotencyKey } : undefined,
      );
      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

export const createSponsorPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { returnUrl: string; environment: StripeEnv }) => {
    if (!envOk(d.environment)) throw new Error("Invalid environment");
    return { ...d, returnUrl: assertReturnUrl(d.returnUrl) };
  })
  .handler(async ({ data, context }): Promise<{ url: string } | { error: string }> => {
    const { data: sub } = await context.supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!sub?.stripe_customer_id) return { error: "No subscription found" };
    try {
      const stripe = createStripeClient(data.environment);
      const portal = await createVerifiedBillingPortal(
        stripe,
        context.userId,
        sub.stripe_customer_id,
        data.environment,
        data.returnUrl,
      );
      return { url: portal.url };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

/** The signed-in sponsor's own row + subscription for the current environment. */
export const getMySponsorship = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { environment: StripeEnv }) => {
    if (!envOk(d.environment)) throw new Error("Invalid environment");
    return d;
  })
  .handler(async ({ data, context }) => {
    const { data: sub } = await context.supabase
      .from("subscriptions")
      .select("price_id,status,current_period_end,cancel_at_period_end")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data: sponsor } = await context.supabase
      .from("sponsors")
      .select(
        "id,name,url,tagline,approved,paid,plan,region,regions,banner_url,banner_path,logo_path,stream_path,qr_url",
      )
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return { sub, sponsor };
  });

export const saveSponsorDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      environment: StripeEnv;
      name: string;
      url: string;
      tagline?: string;
      region?: string;
      regions?: string[];
      banner_url?: string;
      banner_path?: string;
      logo_path?: string;
      stream_path?: string;
      qr_url?: string;
    }) => {
      if (!envOk(d.environment)) throw new Error("Invalid environment");
      const name = String(d.name ?? "")
        .trim()
        .slice(0, 80);
      const url = String(d.url ?? "")
        .trim()
        .slice(0, 300);
      const tagline = String(d.tagline ?? "")
        .trim()
        .slice(0, 80);
      if (!name) throw new Error("Name is required");
      if (!/^https:\/\/[^\s]+$/.test(url)) throw new Error("Link must start with https://");
      const regions = normaliseRegions(d.regions ?? [d.region ?? "all"]);
      const region =
        regions.length === 1 && regions[0] && PLACE_CODES.includes(regions[0]) ? regions[0] : "all";
      const banner_url = String(d.banner_url ?? "")
        .trim()
        .slice(0, 500);
      if (banner_url) throw new Error(UPLOAD_ONLY_MESSAGE);
      const banner_path = String(d.banner_path ?? "")
        .trim()
        .slice(0, 500);
      const logo_path = String(d.logo_path ?? "")
        .trim()
        .slice(0, 500);
      const stream_path = String(d.stream_path ?? "")
        .trim()
        .slice(0, 500);
      const qr_url = String(d.qr_url ?? "")
        .trim()
        .slice(0, 300);
      if (qr_url && !/^https:\/\/[^\s]+$/.test(qr_url))
        throw new Error("QR link must start with https://");
      return {
        environment: d.environment,
        name,
        url,
        tagline,
        region,
        regions,
        banner_url,
        banner_path,
        logo_path,
        stream_path,
        qr_url,
      };
    },
  )
  .handler(async ({ data, context }) => saveSponsorDetailsImpl({ data, context }));

export const listSponsorsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: sponsors } = await supabaseAdmin
      .from("sponsors")
      .select(
        "id,name,url,tagline,plan,region,regions,banner_url,banner_path,approved,paid,active,environment,created_at",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    const { data: enquiries } = await supabaseAdmin
      .from("sponsor_enquiries")
      .select("id,name,email,company,website,message,status,created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    const rows = sponsors ?? [];
    const paths = rows.map((r) => r.banner_path).filter((p): p is string => Boolean(p));
    const signed = paths.length
      ? await supabaseAdmin.storage.from(BANNER_BUCKET).createSignedUrls(paths, BANNER_URL_SECONDS)
      : null;
    const urlByPath = new Map<string, string>();
    const issued = signed?.data ?? [];
    for (const entry of issued) {
      if (entry.path && entry.signedUrl) urlByPath.set(entry.path, entry.signedUrl);
    }
    return {
      sponsors: rows.map((r) => ({
        ...r,
        banner_link: r.banner_path ? (urlByPath.get(r.banner_path) ?? null) : null,
      })),
      enquiries: enquiries ?? [],
    };
  });

/** Owner only: move a quote request along (requested → quote sent → pilot active → licence active → licence expired). */
export const setEnquiryStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; status: string }) => {
    if (!/^[0-9a-f-]{36}$/.test(d.id)) throw new Error("Invalid id");
    if (!isQuoteState(d.status)) throw new Error("Unknown status");
    return { id: d.id, status: d.status };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { data: rows, error } = await context.supabase
      .from("sponsor_enquiries")
      .update({ status: data.status })
      .eq("id", data.id)
      .select("id");
    if (error || !rows?.length) throw new Error("Could not save the status");
    return { ok: true as const };
  });

export const setSponsorApproval = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; approved: boolean }) => {
    if (!/^[0-9a-f-]{36}$/.test(d.id)) throw new Error("Invalid id");
    return { id: d.id, approved: Boolean(d.approved) };
  })
  .handler(async ({ data, context }) => setSponsorApprovalImpl({ data, context }));
