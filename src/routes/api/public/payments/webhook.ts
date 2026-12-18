import { createFileRoute } from "@tanstack/react-router";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";
import { isPaidStatus, planFromPriceId } from "@/lib/sponsor-plans";
import { entitlementFromItems, rentAccessActive, RENT_PRICE } from "@/lib/rent-checkout";
import { checkedWebhookQuery, reportCancellationIdentity } from "@/lib/webhook-persistence";
import { isSettledReportPayment } from "@/lib/report-payment-status";
import { isReportSubscriptionPrice } from "@/lib/reports";

// The projections below describe the fields used by the existing handlers.
// Webhook signatures are verified before dispatch; these types do not change validation or writes.
type PaymentMetadata = {
  kind?: string;
  userId?: string;
  edition?: string;
  reportDate?: string;
};
type SubscriptionItem = {
  price?: {
    id?: string;
    lookup_key?: string | null;
    metadata?: { lovable_external_id?: string };
    product?: string;
  };
  quantity?: number | null;
  current_period_start?: number;
  current_period_end?: number;
};
type SubscriptionPayload = {
  id: string;
  customer: string;
  status: string;
  metadata?: PaymentMetadata;
  items?: { data?: SubscriptionItem[] };
  current_period_start?: number;
  current_period_end?: number;
  cancel_at_period_end?: boolean;
};
type CheckoutPayload = {
  id: string;
  payment_status?: string;
  metadata?: PaymentMetadata | null;
};

// Validate the identity and fields consumed by each supported event before any write.
function validPaymentEvent(type: string, value: unknown): boolean {
  if (
    type !== "customer.subscription.created" &&
    type !== "customer.subscription.updated" &&
    type !== "customer.subscription.deleted" &&
    type !== "checkout.session.completed" &&
    type !== "checkout.session.async_payment_succeeded"
  ) {
    return true;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const object = value as {
    id?: unknown;
    metadata?: unknown;
    payment_status?: unknown;
    customer?: unknown;
    status?: unknown;
    items?: unknown;
    current_period_start?: unknown;
    current_period_end?: unknown;
    cancel_at_period_end?: unknown;
  };
  const nonempty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
  if (!nonempty(object.id)) return false;
  if (object.metadata != null) {
    if (typeof object.metadata !== "object" || Array.isArray(object.metadata)) return false;
    const metadata = object.metadata as Record<string, unknown>;
    for (const key of ["kind", "userId", "edition", "reportDate"]) {
      if (metadata[key] !== undefined && !nonempty(metadata[key])) return false;
    }
  }
  if (type.startsWith("checkout.session.")) {
    return object.payment_status === undefined || typeof object.payment_status === "string";
  }
  if (type === "customer.subscription.deleted") {
    const metadata = object.metadata as PaymentMetadata | null | undefined;
    if (metadata?.kind !== "rent" && metadata?.kind !== "report_sub") return true;
  }
  const timestampOk = (v: unknown) =>
    v === undefined ||
    (typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= 8_640_000_000_000);
  if (
    !nonempty(object.customer) ||
    !nonempty(object.status) ||
    !timestampOk(object.current_period_start) ||
    !timestampOk(object.current_period_end) ||
    (object.cancel_at_period_end !== undefined && typeof object.cancel_at_period_end !== "boolean")
  ) {
    return false;
  }
  if (object.items === undefined) return true;
  if (!object.items || typeof object.items !== "object" || Array.isArray(object.items))
    return false;
  const items = object.items as { data?: unknown };
  if (!Array.isArray(items.data)) return false;
  return items.data.every((value: unknown) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const item = value as {
      quantity?: unknown;
      current_period_start?: unknown;
      current_period_end?: unknown;
    };
    return (
      (item.quantity == null ||
        (typeof item.quantity === "number" &&
          Number.isSafeInteger(item.quantity) &&
          item.quantity >= 0)) &&
      timestampOk(item.current_period_start) &&
      timestampOk(item.current_period_end)
    );
  });
}

/** Rented streams: Stripe drives rent_entitlements (source 'stripe'); manual grants are never overwritten. */
async function syncRent(subscription: SubscriptionPayload, env: StripeEnv, deleted = false) {
  // The legacy entitlement key and channel projection are shared across environments.
  // Do not acknowledge sandbox writes until the scoped schema is accepted.
  if (env === "sandbox") throw new Error("Scoped rent entitlement storage is required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const userId = subscription.metadata?.userId;
  if (!userId) return;
  const existing = await checkedWebhookQuery(
    supabaseAdmin
      .from("rent_entitlements")
      .select("source,environment,stripe_subscription_id,stripe_customer_id")
      .eq("user_id", userId)
      .maybeSingle(),
  );
  if (existing?.source === "manual") return;
  if (
    existing &&
    (existing.source !== "stripe" ||
      existing.environment !== env ||
      existing.stripe_subscription_id !== subscription.id ||
      existing.stripe_customer_id !== subscription.customer)
  ) {
    throw new Error("Rent entitlement identity requires reconciliation");
  }
  const items = (subscription.items?.data ?? []).map((i) => ({
    lookup: i.price?.lookup_key || i.price?.metadata?.lovable_external_id || null,
    quantity: i.quantity ?? 1,
  }));
  const first = subscription.items?.data?.[0];
  const end = first?.current_period_end ?? subscription.current_period_end;
  const periodEnd = end ? new Date(end * 1000) : null;
  const status: string = deleted ? "canceled" : subscription.status;
  const active = rentAccessActive(status, periodEnd, new Date());
  // Metadata alone must not turn an unrelated subscription into a paid stream.
  if (active && !items.some((item) => item.lookup === RENT_PRICE.base && item.quantity > 0)) {
    throw new Error("Rent subscription base product requires reconciliation");
  }
  const projection = {
    user_id: userId,
    ...entitlementFromItems(items),
    active,
    source: "stripe" as const,
    expires_at:
      status === "canceled" || subscription.cancel_at_period_end
        ? (periodEnd?.toISOString() ?? null)
        : null,
    stripe_subscription_id: subscription.id,
    stripe_customer_id: subscription.customer,
    environment: env,
    sub_status: status,
    cancel_at_period_end: !!subscription.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  };
  if (existing) {
    // Recheck the identity and source in the write itself, not only in the earlier read.
    const updated = await checkedWebhookQuery(
      supabaseAdmin
        .from("rent_entitlements")
        .update(projection)
        .eq("user_id", userId)
        .eq("source", "stripe")
        .eq("environment", env)
        .eq("stripe_subscription_id", subscription.id)
        .eq("stripe_customer_id", subscription.customer)
        .select("user_id")
        .maybeSingle(),
    );
    if (!updated) throw new Error("Rent entitlement changed during webhook processing");
  } else {
    // A concurrent grant must cause a retryable conflict, never an overwrite.
    await checkedWebhookQuery(supabaseAdmin.from("rent_entitlements").insert(projection));
  }
  await checkedWebhookQuery(
    supabaseAdmin
      .from("rent_channels")
      .update({ status: active ? "active" : "paused" })
      .eq("user_id", userId),
  );
}

/** Paid PDF reports: subscriptions unlock every edition until the paid period ends. */
async function syncReportSub(subscription: SubscriptionPayload, env: StripeEnv, deleted = false) {
  let userId = subscription.metadata?.userId;
  const edition = subscription.metadata?.edition;
  if (deleted && !userId) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await checkedWebhookQuery(
      supabaseAdmin
        .from("report_subscriptions")
        .select("user_id")
        .eq("stripe_subscription_id", subscription.id)
        .eq("stripe_customer_id", subscription.customer)
        .eq("environment", env)
        .maybeSingle(),
    );
    userId = existing?.user_id;
  }
  if (!userId || (!deleted && edition !== "uk" && edition !== "global")) {
    throw new Error("Report subscription metadata requires reconciliation");
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  if (deleted) {
    const identity = reportCancellationIdentity(
      subscription.id,
      subscription.customer,
      userId,
      env,
    );
    const canceled = await checkedWebhookQuery(
      supabaseAdmin
        .from("report_subscriptions")
        .update({ status: "canceled", updated_at: new Date().toISOString() })
        .eq("stripe_subscription_id", identity.subscriptionId)
        .eq("stripe_customer_id", identity.customerId)
        .eq("user_id", identity.userId)
        .eq("environment", identity.environment)
        .select("stripe_subscription_id")
        .maybeSingle(),
    );
    if (!canceled) throw new Error("Report cancellation identity requires reconciliation");
    return;
  }
  if (edition !== "uk" && edition !== "global") {
    throw new Error("Report subscription edition requires reconciliation");
  }
  if ((subscription.items?.data?.length ?? 0) !== 1) {
    throw new Error("Report subscription item identity requires reconciliation");
  }
  const item = subscription.items?.data?.[0];
  const start = item?.current_period_start ?? subscription.current_period_start;
  const end = item?.current_period_end ?? subscription.current_period_end;
  const priceId =
    item?.price?.lookup_key || item?.price?.metadata?.lovable_external_id || item?.price?.id;
  if (!priceId || !isReportSubscriptionPrice(priceId, edition)) {
    throw new Error("Report subscription catalogue requires reconciliation");
  }
  const projection = {
    user_id: userId,
    edition,
    price_id: priceId,
    stripe_subscription_id: subscription.id,
    stripe_customer_id: subscription.customer,
    status: subscription.status,
    current_period_start: start ? new Date(start * 1000).toISOString() : null,
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
    cancel_at_period_end: !!subscription.cancel_at_period_end,
    environment: env,
    updated_at: new Date().toISOString(),
  };
  const existing = await checkedWebhookQuery(
    supabaseAdmin
      .from("report_subscriptions")
      .select("user_id,stripe_customer_id,environment,status")
      .eq("stripe_subscription_id", subscription.id)
      .maybeSingle(),
  );
  if (existing) {
    if (
      existing.user_id !== userId ||
      existing.stripe_customer_id !== subscription.customer ||
      existing.environment !== env
    ) {
      throw new Error("Report subscription ownership requires reconciliation");
    }
    if (existing.status === "canceled" && subscription.status !== "canceled") {
      throw new Error("Canceled report subscription requires reconciliation");
    }
    const updated = await checkedWebhookQuery(
      supabaseAdmin
        .from("report_subscriptions")
        .update(projection)
        .eq("stripe_subscription_id", subscription.id)
        .eq("user_id", userId)
        .eq("stripe_customer_id", subscription.customer)
        .eq("environment", env)
        .eq("status", existing.status)
        .select("stripe_subscription_id")
        .maybeSingle(),
    );
    if (!updated) throw new Error("Report subscription changed during webhook processing");
  } else {
    await checkedWebhookQuery(supabaseAdmin.from("report_subscriptions").insert(projection));
  }
}

async function recordReportPurchase(session: CheckoutPayload, env: StripeEnv) {
  const m = session.metadata ?? {};
  if (
    !isSettledReportPayment(session.payment_status) ||
    !m.userId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(m.reportDate ?? "") ||
    (m.edition !== "uk" && m.edition !== "global")
  )
    return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await checkedWebhookQuery(
    supabaseAdmin.from("report_purchases").upsert(
      {
        user_id: m.userId,
        edition: m.edition,
        report_date: m.reportDate!,
        stripe_session_id: session.id,
        environment: env,
      },
      { onConflict: "stripe_session_id" },
    ),
  );
}

async function upsertSubscription(subscription: SubscriptionPayload, env: StripeEnv) {
  if (subscription.metadata?.kind === "rent") return syncRent(subscription, env);
  if (subscription.metadata?.kind === "report_sub") return syncReportSub(subscription, env);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const userId = subscription.metadata?.userId;
  const item = subscription.items?.data?.[0];
  const priceId =
    item?.price?.lookup_key || item?.price?.metadata?.lovable_external_id || item?.price?.id;
  const periodStart = item?.current_period_start ?? subscription.current_period_start;
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;
  const status: string = subscription.status;

  if (userId) {
    await checkedWebhookQuery(
      supabaseAdmin.from("subscriptions").upsert(
        {
          user_id: userId,
          stripe_subscription_id: subscription.id,
          stripe_customer_id: subscription.customer,
          product_id: item?.price?.product as string,
          price_id: priceId as string,
          status,
          current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
          current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
          cancel_at_period_end: subscription.cancel_at_period_end || false,
          environment: env,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "stripe_subscription_id" },
      ),
    );
  }

  const plan = planFromPriceId(priceId);
  const paid = isPaidStatus(status);
  const existing = await checkedWebhookQuery(
    supabaseAdmin
      .from("sponsors")
      .select("id")
      .eq("stripe_subscription_id", subscription.id)
      .eq("environment", env)
      .maybeSingle(),
  );
  if (existing) {
    // Plan changes apply immediately; downgrading to Supporter drops the tagline.
    await checkedWebhookQuery(
      supabaseAdmin
        .from("sponsors")
        .update({ paid, plan, kind: "paying", ...(plan === "supporter" ? { tagline: null } : {}) })
        .eq("id", existing.id)
        .eq("environment", env),
    );
  } else if (userId && plan) {
    await checkedWebhookQuery(
      supabaseAdmin.from("sponsors").insert({
        name: "Pending details",
        url: "https://ukstats.co.uk",
        user_id: userId,
        plan,
        stripe_subscription_id: subscription.id,
        environment: env,
        paid,
        approved: false,
        active: false,
        placement: "footer",
      }),
    );
  }
}

async function markCanceled(subscription: SubscriptionPayload, env: StripeEnv) {
  if (subscription.metadata?.kind === "rent") return syncRent(subscription, env, true);
  if (subscription.metadata?.kind === "report_sub") return syncReportSub(subscription, env, true);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await checkedWebhookQuery(
    supabaseAdmin
      .from("subscriptions")
      .update({ status: "canceled", updated_at: new Date().toISOString() })
      .eq("stripe_subscription_id", subscription.id)
      .eq("environment", env),
  );
  await checkedWebhookQuery(
    supabaseAdmin
      .from("sponsors")
      .update({ paid: false })
      .eq("stripe_subscription_id", subscription.id)
      .eq("environment", env),
  );
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live")
          return Response.json({ received: true, ignored: "invalid env" });
        const env: StripeEnv = rawEnv;
        let event: Awaited<ReturnType<typeof verifyWebhook>>;
        try {
          event = await verifyWebhook(request, env);
          if (!validPaymentEvent(event.type, event.data.object)) {
            return new Response("Invalid payment event", { status: 400 });
          }
        } catch (e) {
          console.error("Webhook verification error:", e);
          return new Response("Webhook error", { status: 400 });
        }
        try {
          switch (event.type) {
            case "customer.subscription.created":
            case "customer.subscription.updated":
              await upsertSubscription(event.data.object as SubscriptionPayload, env);
              break;
            case "customer.subscription.deleted":
              await markCanceled(event.data.object as SubscriptionPayload, env);
              break;
            case "checkout.session.completed":
            case "checkout.session.async_payment_succeeded": {
              const session = event.data.object as CheckoutPayload | null;
              if (session?.metadata?.kind === "report") await recordReportPurchase(session, env);
              break;
            }
            default:
              break;
          }
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook processing error:", e);
          return new Response("Webhook processing failed", { status: 500 });
        }
      },
    },
  },
});
