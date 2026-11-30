import { normaliseRegions, PLACE_CODES } from "@/lib/sponsor-regions";
import { COUNTRIES } from "@/lib/countries";
import { createServerFn } from "@tanstack/react-start";
import type Stripe from "stripe";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { type StripeEnv, createStripeClient, getStripeErrorMessage } from "@/lib/stripe.server";
import { SPONSOR_PRICE_IDS, SPONSOR_SLOT_CAPS, slotFull } from "@/lib/sponsor-plans";
import { BANNER_BUCKET, BANNER_URL_SECONDS, isOwnBannerPath } from "@/lib/banner-paths";
import { fundingPaymentError } from "@/lib/funding-policy";
import { assertReturnUrl } from "@/lib/safe-url";
import { linkHostProblem } from "@/lib/banner-link";

const envOk = (e: unknown): e is StripeEnv => e === "sandbox" || e === "live";

async function resolveOrCreateCustomer(
  stripe: ReturnType<typeof createStripeClient>,
  options: { email?: string | undefined; userId?: string | undefined },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) throw new Error("Invalid userId");
  if (options.userId) {
    const found = await stripe.customers.search({ query: `metadata['userId']:'${options.userId}'`, limit: 1 });
    const hit = found.data[0];
    if (hit) return hit.id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    const customer = existing.data[0];
    if (customer) {
      if (options.userId && customer.metadata?.["userId"] !== options.userId) {
        await stripe.customers.update(customer.id, { metadata: { ...customer.metadata, userId: options.userId } });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}

export const createSponsorCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { priceId: string; returnUrl: string; environment: StripeEnv }) => {
    if (!(SPONSOR_PRICE_IDS as readonly string[]).includes(d.priceId)) throw new Error("Invalid plan");
    if (!envOk(d.environment)) throw new Error("Invalid environment");
    return { ...d, returnUrl: assertReturnUrl(d.returnUrl) };
  })
  .handler(async ({ data, context }): Promise<{ clientSecret: string } | { error: string }> => {
    const paused = fundingPaymentError();
    if (paused) return { error: paused };
    try {
      const { data: existing } = await context.supabase
        .from("subscriptions")
        .select("status,current_period_end")
        .eq("user_id", context.userId)
        .eq("environment", data.environment)
        .in("status", ["active", "trialing", "past_due"]);
      if (existing && existing.length) return { error: "You already have an active plan — use Manage subscription to change it." };
      if (SPONSOR_SLOT_CAPS[data.priceId] != null) {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { count } = await supabaseAdmin
          .from("subscriptions")
          .select("id", { count: "exact", head: true })
          .eq("price_id", data.priceId)
          .eq("environment", data.environment)
          .in("status", ["active", "trialing", "past_due"]);
        if (slotFull(data.priceId, count ?? 0)) return { error: "All slots for this plan are taken. Please choose another plan or contact us." };
      }

      const { data: u } = await context.supabase.auth.getUser();
      const stripe = createStripeClient(data.environment);
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      const price = prices.data[0];
      if (!price) return { error: "Plan not found" };
      const customerId = await resolveOrCreateCustomer(stripe, { email: u.user?.email ?? undefined, userId: context.userId });
      const session = await stripe.checkout.sessions.create({
        line_items: [{ price: price.id, quantity: 1 }],
        mode: "subscription",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer: customerId,
        managed_payments: { enabled: true },
        metadata: { userId: context.userId, managed_payments: "true" },
        subscription_data: { metadata: { userId: context.userId } },
      } as Stripe.Checkout.SessionCreateParams);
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
      const portal = await stripe.billingPortal.sessions.create({ customer: sub.stripe_customer_id, return_url: data.returnUrl });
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
      .select("id,name,url,tagline,approved,paid,plan,region,regions,banner_url,banner_path,logo_path,stream_path,qr_url")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return { sub, sponsor };
  });

export const saveSponsorDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: {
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
    const name = String(d.name ?? "").trim().slice(0, 80);
    const url = String(d.url ?? "").trim().slice(0, 300);
    const tagline = String(d.tagline ?? "").trim().slice(0, 80);
    if (!name) throw new Error("Name is required");
    if (!/^https:\/\/[^\s]+$/.test(url)) throw new Error("Link must start with https://");
    const regions = normaliseRegions(d.regions ?? [d.region ?? "all"]);
    const region = regions.length === 1 && regions[0] && PLACE_CODES.includes(regions[0]) ? regions[0] : "all";
    const banner_url = String(d.banner_url ?? "").trim().slice(0, 500);
    if (banner_url && !/^https:\/\/[^\s]+$/.test(banner_url)) throw new Error("Banner image link must start with https://");
    const banner_path = String(d.banner_path ?? "").trim().slice(0, 500);
    const logo_path = String(d.logo_path ?? "").trim().slice(0, 500);
    const stream_path = String(d.stream_path ?? "").trim().slice(0, 500);
    const qr_url = String(d.qr_url ?? "").trim().slice(0, 300);
    if (qr_url && !/^https:\/\/[^\s]+$/.test(qr_url)) throw new Error("QR link must start with https://");
    return { environment: d.environment, name, url, tagline, region, regions, banner_url, banner_path, logo_path, stream_path, qr_url };
  })
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("sponsors")
      .select("id,plan,banner_path,logo_path,stream_path")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!row) return { error: "No paid plan found yet — give it a few seconds after paying." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const isSponsor = row.plan === "sponsor";
    const previous = (row as { banner_path?: string | null }).banner_path ?? null;

    // A picture is only believed once we've read its real size from the bytes.
    let banner_path: string | null = null;
    if (isSponsor && data.banner_path) {
      if (!isOwnBannerPath(data.banner_path, context.userId)) return { error: "That picture isn't yours to use." };
      const { checkBannerUpload } = await import("@/lib/banner.server");
      const check = await checkBannerUpload(supabaseAdmin, data.banner_path);
      if (!check.ok) {
        await supabaseAdmin.storage.from(BANNER_BUCKET).remove([data.banner_path]);
        return { error: check.message };
      }
      banner_path = data.banner_path;
    }

    let banner_url: string | null = null;
    if (isSponsor && !banner_path && data.banner_url) {
      // Store for review only. A sponsor must never choose a server fetch;
      // the administrator checks the real bytes when approving this row.
      const problem = linkHostProblem(data.banner_url);
      if (problem) return { error: problem };
      banner_url = data.banner_url;
    }

    // Logo and stream picture: checked from their real bytes, like the banner.
    const prevRow = row as { logo_path?: string | null; stream_path?: string | null };
    const pics: { logo_path: string | null; stream_path: string | null } = { logo_path: null, stream_path: null };
    for (const [key, kind] of [["logo_path", "logo"], ["stream_path", "stream"]] as const) {
      const p = data[key];
      if (!p) continue;
      if (p === prevRow[key]) { pics[key] = p; continue; }
      if (!isOwnBannerPath(p, context.userId)) return { error: "That picture isn't yours to use." };
      const { checkPictureUpload } = await import("@/lib/banner.server");
      const check = await checkPictureUpload(supabaseAdmin, p, kind);
      if (!check.ok) { await supabaseAdmin.storage.from(BANNER_BUCKET).remove([p]); return { error: check.message }; }
      pics[key] = p;
    }

    const { error } = await supabaseAdmin
      .from("sponsors")
      .update({
        ...pics,
        qr_url: data.qr_url || null,
        name: data.name,
        url: data.url,
        tagline: isSponsor ? data.tagline || null : null,
        region: data.region,
        regions: data.regions,
        banner_url,
        banner_path,
        approved: false,
        active: false,
      })
      .eq("id", row.id);
    if (error) return { error: "Couldn't save" };
    const stale = [previous && previous !== banner_path ? previous : null, prevRow.logo_path && prevRow.logo_path !== pics.logo_path ? prevRow.logo_path : null, prevRow.stream_path && prevRow.stream_path !== pics.stream_path ? prevRow.stream_path : null].filter((x): x is string => Boolean(x));
    if (stale.length) await supabaseAdmin.storage.from(BANNER_BUCKET).remove(stale);
    return { ok: true as const };
  });

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Forbidden");
}

export const listSponsorsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: sponsors } = await supabaseAdmin
      .from("sponsors")
      .select("id,name,url,tagline,plan,region,regions,banner_url,banner_path,approved,paid,active,environment,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    const { data: enquiries } = await supabaseAdmin
      .from("sponsor_enquiries")
      .select("id,name,email,company,website,message,created_at")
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
      sponsors: rows.map((r) => ({ ...r, banner_link: r.banner_path ? urlByPath.get(r.banner_path) ?? null : null })),
      enquiries: enquiries ?? [],
    };
  });

export const setSponsorApproval = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { id: string; approved: boolean }) => {
    if (!/^[0-9a-f-]{36}$/.test(d.id)) throw new Error("Invalid id");
    return { id: d.id, approved: Boolean(d.approved) };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: reviewed, error: readError } = await supabaseAdmin.from("sponsors")
      .select("id,banner_url,banner_path").eq("id", data.id).maybeSingle();
    if (readError || !reviewed) return { error: "Couldn't find that sponsor. Please refresh and try again." };
    if (data.approved && !reviewed.banner_path && reviewed.banner_url) {
      const { checkBannerLink } = await import("@/lib/banner.server");
      const check = await checkBannerLink(reviewed.banner_url);
      if (!check.ok) return { error: check.message };
    }
    let update = supabaseAdmin.from("sponsors").update({ approved: data.approved, active: data.approved }).eq("id", data.id);
    if (data.approved) {
      // The sponsor cannot swap the artwork while the approved link is checked.
      update = reviewed.banner_url ? update.eq("banner_url", reviewed.banner_url) : update.is("banner_url", null);
      update = reviewed.banner_path ? update.eq("banner_path", reviewed.banner_path) : update.is("banner_path", null);
    }
    const { data: changed, error: updateError } = await update.select("id").maybeSingle();
    if (updateError || !changed) return { error: "The sponsor details changed. Please refresh and review them again." };
    if (!data.approved) {
      // Links already handed out are tied to the picture's address: moving the
      // pictures makes every earlier link stop working straight away.
      const { data: row } = await supabaseAdmin.from("sponsors").select("banner_path,logo_path,stream_path").eq("id", data.id).maybeSingle();
      const moved: { banner_path?: string; logo_path?: string; stream_path?: string } = {};
      for (const col of ["banner_path", "logo_path", "stream_path"] as const) {
        const from = row?.[col];
        if (!from) continue;
        const slash = from.lastIndexOf("/");
        const ext = from.slice(from.lastIndexOf(".") + 1);
        const to = `${from.slice(0, slash)}/${Date.now()}${Math.floor(Math.random() * 1e6)}.${ext}`;
        const { error } = await supabaseAdmin.storage.from(BANNER_BUCKET).move(from, to);
        if (!error) moved[col] = to;
      }
      if (Object.keys(moved).length) await supabaseAdmin.from("sponsors").update(moved).eq("id", data.id);
    }
    return { ok: true };
  });
