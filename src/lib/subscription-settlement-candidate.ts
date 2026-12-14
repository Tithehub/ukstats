import {
  reconcileCommercialSubscription,
  type CommercialProjection,
} from "./commercial-reconciliation-candidate";
import type { RecoveredSession, UnboundCheckout } from "./checkout-recovery-candidate";
import {
  reconcileRentSubscription,
  type Observation,
  type ReconciliationEvent,
} from "./payment-reconciliation-candidate";
import { RENT_PRICE_IDS } from "./rent-checkout";

interface SubscriptionSource {
  id: string;
  livemode: boolean;
  customer: string;
  status: string;
  metadata: { userId: string; kind?: string; edition?: "uk" | "global" };
  cancel_at_period_end: boolean;
  current_period_end: number | null;
  items: {
    data: { price: { id: string; lookup_key: string }; quantity: number }[];
  };
}

interface SubscriptionSession extends RecoveredSession {
  mode: string;
  paymentStatus: string;
  subscriptionId: string;
}

export interface SubscriptionCheckout extends UnboundCheckout {
  kind: "rent" | "sponsor" | "report_sub";
}

interface SettlementStore {
  begin(event: ReconciliationEvent): Promise<string>;
  apply(
    event: ReconciliationEvent,
    generation: string,
    userId: string,
    projection: Observation["entitlement"] | CommercialProjection,
  ): Promise<boolean>;
}

function matches(
  expected: UnboundCheckout["lineItems"],
  actual: UnboundCheckout["lineItems"],
): boolean {
  const keys = (items: UnboundCheckout["lineItems"]) =>
    items.map((item) => JSON.stringify([item.price, item.quantity])).sort();
  return (
    expected.length > 0 &&
    actual.every(
      (item) => item.price && Number.isSafeInteger(item.quantity) && item.quantity > 0,
    ) &&
    JSON.stringify(keys(expected)) === JSON.stringify(keys(actual))
  );
}

/** Isolated initial settlement only. Caller verifies signature and loads persisted reservation. */
export async function settleSubscriptionCheckout(
  event: ReconciliationEvent,
  reservation: SubscriptionCheckout,
  sessionId: string,
  retrieve: () => Promise<{ session: SubscriptionSession; subscription: SubscriptionSource }>,
  store: SettlementStore,
  now: Date,
): Promise<"applied" | "duplicate"> {
  if (event.environment !== reservation.environment || !sessionId || !event.eventId) {
    throw new Error("Invalid subscription settlement event");
  }
  const generation = await store.begin(event);
  const { session, subscription } = await retrieve();
  const items = subscription.items.data;
  if (
    session.id !== sessionId ||
    session.environment !== event.environment ||
    session.reservationId !== reservation.id ||
    session.customerId !== reservation.customerId ||
    session.userId !== reservation.userId ||
    session.subscriptionId !== event.subscriptionId ||
    session.mode !== "subscription" ||
    session.status !== "complete" ||
    session.paymentStatus !== "paid" ||
    subscription.id !== event.subscriptionId ||
    subscription.customer !== reservation.customerId ||
    subscription.metadata.userId !== reservation.userId ||
    subscription.livemode !== (event.environment === "live") ||
    !matches(reservation.lineItems, session.lineItems) ||
    !matches(
      reservation.lineItems,
      items.map((item) => ({ price: item.price.id, quantity: item.quantity })),
    )
  ) {
    throw new Error("Unverified subscription settlement");
  }
  const begin = async () => generation;
  if (reservation.kind === "rent") {
    if (
      subscription.metadata.kind !== "rent" ||
      items.some((item) => !RENT_PRICE_IDS.includes(item.price.lookup_key))
    ) {
      throw new Error("Invalid rented stream subscription");
    }
    return reconcileRentSubscription(
      event,
      async () => ({
        environment: event.environment,
        subscriptionId: subscription.id,
        userId: subscription.metadata.userId,
        kind: "rent",
        status: subscription.status,
        periodEnd: subscription.current_period_end,
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        items: items.map((item) => ({ lookup: item.price.lookup_key, quantity: item.quantity })),
      }),
      {
        begin,
        apply: (o) => store.apply(event, o.generation, o.userId, o.entitlement),
      },
      now,
    );
  }
  return reconcileCommercialSubscription(
    event,
    reservation.kind,
    async () => subscription,
    { begin, apply: store.apply },
    now,
  );
}
