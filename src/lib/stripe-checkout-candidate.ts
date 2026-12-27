import type Stripe from "stripe";
import type { CheckoutProvider, CheckoutSession } from "./checkout-coordination-candidate";

type Environment = "live" | "sandbox";
type SessionFields = Pick<
  Stripe.Checkout.Session,
  "id" | "livemode" | "metadata" | "status" | "client_secret"
>;
interface Sessions {
  create(
    params: Stripe.Checkout.SessionCreateParams,
    options: Stripe.RequestOptions,
  ): Promise<SessionFields>;
  retrieve(id: string): Promise<SessionFields>;
}

function normalize(session: SessionFields, environment: Environment): CheckoutSession {
  const reservationId = session.metadata?.["checkout_reservation_id"];
  if (
    session.livemode !== (environment === "live") ||
    !reservationId ||
    !session.id ||
    !session.status
  ) {
    throw new Error("Invalid Stripe checkout response");
  }
  return {
    id: session.id,
    environment,
    reservationId,
    status: session.status,
    clientSecret: session.client_secret,
  };
}

/** Unconnected candidate: the caller supplies an environment-specific Stripe SDK client. */
export function stripeCheckoutAdapter(
  getSessions: (environment: Environment) => Sessions,
): CheckoutProvider {
  return {
    async create(environment, parameters, key, reservationId) {
      // Parameters are constructed and authorized by the trusted server, never the browser.
      const params = parameters as Stripe.Checkout.SessionCreateParams;
      const session = await getSessions(environment).create(
        {
          ...params,
          metadata: { ...params.metadata, checkout_reservation_id: reservationId },
        },
        { idempotencyKey: key },
      );
      const result = normalize(session, environment);
      if (result.reservationId !== reservationId) throw new Error("Stripe reservation mismatch");
      return result;
    },
    async retrieve(environment, sessionId) {
      const session = normalize(await getSessions(environment).retrieve(sessionId), environment);
      if (session.id !== sessionId) throw new Error("Stripe session mismatch");
      return session;
    },
  };
}
