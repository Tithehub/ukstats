// Existing authenticated checkout handler, separated from the TanStack transform for direct tests.
import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { StripeEnv } from "@/lib/stripe.server";
import { FOUNDING_RENT_SLOTS, RENT_PRICE_IDS, type RentPlan } from "@/lib/rent-checkout";
import { checkedCheckoutCount, checkedCheckoutValue } from "@/lib/checkout-lookup";
import { reportCheckoutKey } from "@/lib/report-checkout-key";
import { resolveCheckoutCustomer, verifyCheckoutCustomer } from "@/lib/checkout-customer";
import {
  buildRentParameters,
  verifyRentCheckoutPrices,
} from "@/lib/commercial-checkout-parameters-candidate";

export async function createRentCheckoutImpl({
  data,
  context,
}: {
  data: {
    plan: RentPlan;
    returnUrl: string;
    environment: StripeEnv;
    attemptId?: string | undefined;
  };
  context: { supabase: SupabaseClient<Database>; userId: string };
}): Promise<{ clientSecret: string } | { error: string }> {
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
}
