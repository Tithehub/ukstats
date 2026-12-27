import type { CheckoutSession, CheckoutStore } from "./checkout-coordination-candidate";

export interface UnboundCheckout {
  id: string;
  environment: "live" | "sandbox";
  customerId: string;
  userId: string;
  lineItems: { price: string; quantity: number }[];
}

export interface RecoveredSession extends CheckoutSession {
  customerId: string;
  userId: string;
  lineItems: { price: string; quantity: number }[];
}

function sameItems(expected: UnboundCheckout["lineItems"], actual: UnboundCheckout["lineItems"]) {
  if (expected.length === 0 || expected.length !== actual.length) return false;
  const key = (item: { price: string; quantity: number }) =>
    JSON.stringify([item.price, item.quantity]);
  const a = expected.map(key).sort();
  const b = actual.map(key).sort();
  return a.every((item, index) => item === b[index]);
}

/** Candidate for operator-assisted recovery. Never creates a new provider session. */
export async function reconcileUnboundCheckout(
  reservation: UnboundCheckout,
  sessionId: string,
  retrieve: (environment: UnboundCheckout["environment"], id: string) => Promise<RecoveredSession>,
  store: Pick<CheckoutStore, "bind">,
): Promise<RecoveredSession> {
  const session = await retrieve(reservation.environment, sessionId);
  if (
    !sessionId ||
    session.id !== sessionId ||
    session.reservationId !== reservation.id ||
    session.environment !== reservation.environment ||
    session.customerId !== reservation.customerId ||
    session.userId !== reservation.userId ||
    !sameItems(reservation.lineItems, session.lineItems) ||
    !["open", "complete", "expired"].includes(session.status)
  ) {
    throw new Error("Unverified checkout recovery");
  }
  if ((await store.bind(reservation.id, reservation.environment, session.id)) !== session.id) {
    throw new Error("Checkout recovery binding conflict");
  }
  // Recovery binds identity only. Expiration and paid fulfillment require their own checks.
  return { ...session, clientSecret: null };
}
