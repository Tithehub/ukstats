import { entitlementFromItems, rentAccessActive } from "./rent-checkout";
import type { Entitlement } from "./rent-entitlements";

type Environment = "live" | "sandbox";

export interface ReconciliationEvent {
  environment: Environment;
  eventId: string;
  subscriptionId: string;
}

export interface ProviderSnapshot {
  environment: Environment;
  subscriptionId: string;
  userId: string;
  kind: "rent";
  status: string;
  periodEnd: number | null;
  cancelAtPeriodEnd: boolean;
  items: { lookup: string | null; quantity: number }[];
}

export interface Observation extends ReconciliationEvent {
  generation: string;
  userId: string;
  entitlement: Entitlement;
}

export interface ReconciliationStore {
  begin(event: ReconciliationEvent): Promise<string>;
  apply(observation: Observation): Promise<boolean>;
}

/** Isolated candidate. The caller must verify the event signature before invoking it. */
export async function reconcileRentSubscription(
  event: ReconciliationEvent,
  provider: (event: ReconciliationEvent) => Promise<ProviderSnapshot>,
  store: ReconciliationStore,
  now: Date,
): Promise<"applied" | "duplicate"> {
  const generation = await store.begin(event);
  const snapshot = await provider(event);
  if (
    snapshot.environment !== event.environment ||
    snapshot.subscriptionId !== event.subscriptionId ||
    snapshot.kind !== "rent" ||
    !snapshot.userId
  ) {
    throw new Error("Provider subscription identity mismatch");
  }
  const end = snapshot.periodEnd === null ? null : new Date(snapshot.periodEnd * 1000);
  if (end && !Number.isFinite(end.getTime())) throw new Error("Invalid period end");
  if (snapshot.items.some((item) => !Number.isSafeInteger(item.quantity) || item.quantity < 1)) {
    throw new Error("Invalid subscription quantity");
  }
  const entitlement = {
    ...entitlementFromItems(snapshot.items),
    active: rentAccessActive(snapshot.status, end, now),
    expires_at:
      snapshot.status === "canceled" || snapshot.cancelAtPeriodEnd
        ? (end?.toISOString() ?? null)
        : null,
  };
  const applied = await store.apply({
    ...event,
    generation,
    userId: snapshot.userId,
    entitlement,
  });
  return applied ? "applied" : "duplicate";
}
