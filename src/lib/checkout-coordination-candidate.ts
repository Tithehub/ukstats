type Environment = "live" | "sandbox";

export interface CheckoutRequest {
  intentId: string;
  userId: string;
  environment: Environment;
  product: "report" | "sponsor" | "rent";
  scope: string;
  parameters: Record<string, unknown>;
}

export interface CheckoutReservation {
  id: string;
  createdAt: string;
  sessionId: string | null;
  parameters: Record<string, unknown>;
}

export interface CheckoutSession {
  id: string;
  environment: Environment;
  reservationId: string;
  status: "open" | "complete" | "expired";
  clientSecret: string | null;
}

export interface CheckoutStore {
  reserve(request: CheckoutRequest): Promise<CheckoutReservation>;
  bind(id: string, environment: Environment, sessionId: string): Promise<string>;
  abandonExpired(id: string, environment: Environment, sessionId: string): Promise<void>;
}

export interface CheckoutProvider {
  create(
    environment: Environment,
    parameters: Record<string, unknown>,
    key: string,
    reservationId: string,
  ): Promise<CheckoutSession>;
  retrieve(environment: Environment, sessionId: string): Promise<CheckoutSession>;
}

// Conservative candidate policy, not a claim about the provider's retention window.
const RETRY_WINDOW_MS = 60 * 60 * 1000;

/** Isolated candidate; request parameters must be built and authorized on the server. */
export async function coordinateCheckout(
  request: CheckoutRequest,
  store: CheckoutStore,
  provider: CheckoutProvider,
  clock: () => Date = () => new Date(),
): Promise<CheckoutSession> {
  const reservation = await store.reserve(request);
  const created = Date.parse(reservation.createdAt);
  const age = clock().getTime() - created;
  if (!Number.isFinite(age) || age < 0) throw new Error("Invalid reservation clock");
  if (!reservation.sessionId && age >= RETRY_WINDOW_MS) {
    throw new Error("Unbound checkout requires reconciliation");
  }
  if (
    !reservation.parameters ||
    typeof reservation.parameters !== "object" ||
    Array.isArray(reservation.parameters)
  ) {
    throw new Error("Missing persisted checkout parameters");
  }
  const key = `checkout:${request.environment}:${reservation.id}`;
  const session = reservation.sessionId
    ? await provider.retrieve(request.environment, reservation.sessionId)
    : await provider.create(request.environment, reservation.parameters, key, reservation.id);
  if (
    !session.id ||
    session.environment !== request.environment ||
    session.reservationId !== reservation.id ||
    (reservation.sessionId !== null && session.id !== reservation.sessionId) ||
    !["open", "complete", "expired"].includes(session.status) ||
    (session.status === "open" && !session.clientSecret)
  ) {
    throw new Error("Provider checkout identity mismatch");
  }
  if ((await store.bind(reservation.id, request.environment, session.id)) !== session.id) {
    throw new Error("Checkout binding mismatch");
  }
  if (session.status === "expired") {
    await store.abandonExpired(reservation.id, request.environment, session.id);
  }
  // Completed sessions remain reserved until fulfillment reconciliation.
  return session.status === "open" ? session : { ...session, clientSecret: null };
}
