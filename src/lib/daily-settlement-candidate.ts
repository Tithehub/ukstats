import type { RecoveredSession, UnboundCheckout } from "./checkout-recovery-candidate";

export interface DailySettlement extends RecoveredSession {
  mode: string;
  paymentStatus: string;
  amount: number | null;
  currency: string | null;
}

export interface VerifiedEvent {
  id: string;
  environment: UnboundCheckout["environment"];
  sessionId: string;
}

/** Candidate only: caller verifies signature and loads the immutable reservation from the database. */
export async function settleDailyReport(
  event: VerifiedEvent,
  reservation: UnboundCheckout,
  retrieve: (environment: VerifiedEvent["environment"], id: string) => Promise<DailySettlement>,
  fulfill: (event: VerifiedEvent, session: DailySettlement) => Promise<boolean>,
): Promise<"fulfilled" | "duplicate"> {
  if (!event.id || !event.sessionId || event.environment !== reservation.environment) {
    throw new Error("Invalid settlement event");
  }
  const session = await retrieve(event.environment, event.sessionId);
  const expected = reservation.lineItems[0];
  const actual = session.lineItems[0];
  if (
    session.id !== event.sessionId ||
    session.environment !== event.environment ||
    session.reservationId !== reservation.id ||
    session.customerId !== reservation.customerId ||
    session.userId !== reservation.userId ||
    reservation.lineItems.length !== 1 ||
    session.lineItems.length !== 1 ||
    !expected?.price ||
    actual?.price !== expected.price ||
    expected.quantity !== 1 ||
    actual?.quantity !== 1 ||
    session.mode !== "payment" ||
    session.status !== "complete" ||
    session.paymentStatus !== "paid" ||
    session.amount !== 75 ||
    session.currency !== "gbp"
  ) {
    throw new Error("Unverified daily report settlement");
  }
  return (await fulfill(event, session)) ? "fulfilled" : "duplicate";
}
