import { createServerFn } from "@tanstack/react-start";
import type Stripe from "stripe";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  canDownload,
  hasDailyReportPurchase,
  isReportPriceId,
  REPORT_PRICES,
  reportFileName,
  type ReportEdition,
  type ReportKind,
  type ReportPriceId,
  type ReportPurchase,
  type ReportSub,
} from "@/lib/reports";
import type { StripeEnv } from "@/lib/stripe.server";
import { assertReturnUrl } from "@/lib/safe-url";
import { checkedCheckoutValue } from "@/lib/checkout-lookup";
import { reportCheckoutKey } from "@/lib/report-checkout-key";
import {
  createVerifiedBillingPortal,
  resolveCheckoutCustomer,
  verifyCheckoutCustomer,
} from "@/lib/checkout-customer";
import { buildReportCheckoutParameters } from "@/lib/report-checkout-parameters-candidate";

const envOk = (e: unknown): e is StripeEnv => e === "sandbox" || e === "live";
const dateOk = (d: unknown): d is string => {
  if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const parsed = new Date(d + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === d;
};
const editionOk = (e: unknown): e is ReportEdition => e === "uk" || e === "global";
const kindOk = (k: unknown): k is ReportKind => k === "daily" || k === "weekly" || k === "monthly";
const today = async () => (await import("@/lib/daily")).londonDate();

export interface ReportEditionRow {
  edition: ReportEdition;
  kind: ReportKind;
  report_date: string;
  pages: number | null;
}

/** Public archive of built editions (no file access). */
export const listReportEditions = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ editions: ReportEditionRow[]; today: string }> => {
    const { createClient } = await import("@supabase/supabase-js");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const sb = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
            h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data } = await sb.rpc("list_report_editions", { max_rows: 120 });
    return { editions: (data ?? []) as ReportEditionRow[], today: await today() };
  },
);

export interface MyReportAccess {
  purchases: ReportPurchase[];
  subs: (ReportSub & { price_id: string; cancel_at_period_end: boolean })[];
}

export const getMyReportAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { environment: StripeEnv }) => {
    if (!envOk(d.environment)) throw new Error("Invalid environment");
    return d;
  })
  .handler(async ({ data, context }): Promise<MyReportAccess> => {
    const [p, s] = await Promise.all([
      context.supabase
        .from("report_purchases")
        .select("edition,report_date")
        .eq("user_id", context.userId)
        .eq("environment", data.environment),
      context.supabase
        .from("report_subscriptions")
        .select(
          "edition,status,current_period_start,current_period_end,price_id,cancel_at_period_end",
        )
        .eq("user_id", context.userId)
        .eq("environment", data.environment)
        .order("created_at", { ascending: false }),
    ]);
    return {
      purchases: (p.data ?? []) as ReportPurchase[],
      subs: (s.data ?? []) as MyReportAccess["subs"],
    };
  });

export const createReportCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: {
      priceId: ReportPriceId;
      date?: string | undefined;
      attemptId?: string;
      returnUrl: string;
      environment: StripeEnv;
    }) => {
      if (!envOk(d.environment)) throw new Error("Invalid environment");
      if (!isReportPriceId(d.priceId)) throw new Error("Invalid plan");
      if (d.date !== undefined && !dateOk(d.date)) throw new Error("Invalid date");
      if (d.attemptId !== undefined && typeof d.attemptId !== "string") {
        throw new Error("Invalid checkout attempt");
      }
      return { ...d, returnUrl: assertReturnUrl(d.returnUrl) };
    },
  )
  .handler(async ({ data, context }): Promise<{ clientSecret: string } | { error: string }> => {
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    const plan = REPORT_PRICES[data.priceId];
    const date = data.date ?? (await today());
    try {
      const idempotencyKey =
        data.attemptId === undefined
          ? undefined
          : reportCheckoutKey(context.userId, data.environment, data.attemptId);
      if (!plan.interval) {
        const now = await today();
        if (date > now) return { error: "That report has not been published yet." };
        // A past day is sold only when its report exists; today's is built on first download.
        if (date !== now) {
          const { dailyReportBuilt } = await import("@/lib/report-availability.server");
          if (!(await dailyReportBuilt(date)))
            return { error: "No report was built for that day, so it can't be bought." };
        }
        const ownedResult = await context.supabase
          .from("report_purchases")
          .select("edition,report_date")
          .eq("user_id", context.userId)
          .eq("environment", data.environment)
          .eq("report_date", date);
        const owned = checkedCheckoutValue(ownedResult);
        if (hasDailyReportPurchase(owned ?? [], date))
          return { error: "You already own this report — download it below." };
      } else {
        const subsResult = await context.supabase
          .from("report_subscriptions")
          .select("status,current_period_end,edition")
          .eq("user_id", context.userId)
          .eq("environment", data.environment);
        const subs = checkedCheckoutValue(subsResult);
        if ((subs ?? []).some((s) => ["active", "trialing", "past_due"].includes(s.status)))
          return {
            error:
              "You already have a reports subscription — use Manage subscription to change it.",
          };
      }
      const stripe = createStripeClient(data.environment);
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId], limit: 2 });
      const price = prices.data[0];
      if (
        prices.has_more ||
        prices.data.length !== 1 ||
        !price ||
        price.livemode !== (data.environment === "live") ||
        price.lookup_key !== data.priceId ||
        !price.active ||
        price.currency !== "gbp" ||
        price.unit_amount !== plan.pence ||
        (price.recurring?.interval ?? null) !== plan.interval ||
        (price.recurring?.interval_count ?? 1) !== 1
      ) {
        return { error: "Report price requires reconciliation." };
      }
      const { data: u } = await context.supabase.auth.getUser();
      const customer = await resolveCheckoutCustomer(
        stripe,
        context.userId,
        u.user?.email ?? undefined,
      );
      await verifyCheckoutCustomer(stripe, context.userId, customer, data.environment);
      const params = buildReportCheckoutParameters(
        { priceId: data.priceId, date, returnUrl: data.returnUrl },
        context.userId,
        customer,
        {
          id: price.id,
          lookupKey: price.lookup_key,
          currency: price.currency,
          amount: price.unit_amount,
          active: price.active,
          interval: price.recurring?.interval ?? null,
          intervalCount: price.recurring?.interval_count ?? 1,
        },
        await today(),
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

/** Returns the PDF itself (base64) to a caller entitled to it — never a shareable link. */
export const getReportDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: { edition: ReportEdition; kind: ReportKind; date: string; environment: StripeEnv }) => {
      if (!envOk(d.environment) || !editionOk(d.edition) || !kindOk(d.kind) || !dateOk(d.date))
        throw new Error("Invalid request");
      return d;
    },
  )
  .handler(
    async ({
      data,
      context,
    }): Promise<{ base64: string; fileName: string } | { error: string }> => {
      const [p, s] = await Promise.all([
        context.supabase
          .from("report_purchases")
          .select("edition,report_date")
          .eq("user_id", context.userId)
          .eq("environment", data.environment),
        context.supabase
          .from("report_subscriptions")
          .select("edition,status,current_period_start,current_period_end")
          .eq("user_id", context.userId)
          .eq("environment", data.environment),
      ]);
      if (!canDownload(data, (p.data ?? []) as ReportPurchase[], (s.data ?? []) as ReportSub[]))
        return { error: "This report isn't included in your purchases." };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: row } = await supabaseAdmin
        .from("report_editions")
        .select("storage_path")
        .eq("edition", data.edition)
        .eq("kind", data.kind)
        .eq("report_date", data.date)
        .maybeSingle();
      let path = row?.storage_path;
      if (!path) {
        if (data.date !== (await today())) return { error: "No report was built for that day." };
        try {
          const { generateEdition } = await import("@/lib/reports.server");
          path = await generateEdition(data.edition, data.kind, data.date);
        } catch (e) {
          console.error("report build failed", e);
          return { error: "Today's report is still being prepared — try again in a minute." };
        }
      }
      const fileName = reportFileName(data.edition, data.kind, data.date);
      const { data: file, error } = await supabaseAdmin.storage.from("reports").download(path);
      if (error || !file) return { error: "Could not prepare the download." };
      const bytes = new Uint8Array(await file.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000)
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { base64: btoa(bin), fileName };
    },
  );

export const createReportPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { returnUrl: string; environment: StripeEnv }) => {
    if (!envOk(d.environment)) throw new Error("Invalid environment");
    return { ...d, returnUrl: assertReturnUrl(d.returnUrl) };
  })
  .handler(async ({ data, context }): Promise<{ url: string } | { error: string }> => {
    const { createStripeClient, getStripeErrorMessage } = await import("@/lib/stripe.server");
    const { data: sub } = await context.supabase
      .from("report_subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", context.userId)
      .eq("environment", data.environment)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!sub?.stripe_customer_id) return { error: "No subscription found" };
    try {
      const portal = await createVerifiedBillingPortal(
        createStripeClient(data.environment),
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
