import type Stripe from "stripe";

type CustomerIdentity = Pick<Stripe.Customer, "id" | "metadata">;
interface CustomerPage {
  data: CustomerIdentity[];
  has_more: boolean;
}
interface Customers {
  search(params: Stripe.CustomerSearchParams): Promise<CustomerPage>;
  list(params: Stripe.CustomerListParams): Promise<CustomerPage>;
  create(
    params: Stripe.CustomerCreateParams,
    options: Stripe.RequestOptions,
  ): Promise<CustomerIdentity>;
}

/** Email is a lookup hint, not proof of ownership. Never overwrite legacy metadata. */
export async function resolveCheckoutCustomer(
  stripe: { customers: Customers },
  userId: string,
  email?: string,
): Promise<string> {
  if (!/^[a-zA-Z0-9_-]+$/.test(userId)) throw new Error("Invalid userId");
  const verified = await stripe.customers.search({
    query: `metadata['userId']:'${userId}'`,
    limit: 2,
  });
  const select = (page: CustomerPage): string | undefined => {
    if (page.has_more || page.data.length > 1) {
      throw new Error("Customer ownership requires reconciliation");
    }
    const customer = page.data[0];
    if (!customer) return undefined;
    if (!customer.id || customer.metadata?.["userId"] !== userId) {
      throw new Error("Customer ownership requires reconciliation");
    }
    return customer.id;
  };
  const found = select(verified);
  if (found) return found;
  if (email) {
    const existing = select(await stripe.customers.list({ email, limit: 2 }));
    if (existing) return existing;
  }
  // Keep creation parameters stable across products and email changes. Email is only a lookup hint.
  // Provider idempotency is bounded; durable ownership reconciliation is still required.
  const created = await stripe.customers.create(
    { metadata: { userId } },
    { idempotencyKey: `ukstats-customer-v1:${userId}` },
  );
  if (!created.id || created.metadata?.["userId"] !== userId) {
    throw new Error("Customer ownership requires reconciliation");
  }
  return created.id;
}

type PortalCustomer =
  | Pick<Stripe.Customer, "id" | "metadata" | "livemode">
  | Pick<Stripe.DeletedCustomer, "id" | "deleted">;

interface BillingProvider {
  customers: {
    retrieve(id: string): Promise<PortalCustomer>;
  };
  billingPortal: {
    sessions: {
      create(params: Stripe.BillingPortal.SessionCreateParams): Promise<{ url: string }>;
    };
  };
}

/** A stored customer ID alone is not proof of current provider ownership. */
export async function verifyCheckoutCustomer(
  stripe: Pick<BillingProvider, "customers">,
  userId: string,
  customerId: string,
  environment: "sandbox" | "live",
): Promise<{ customerOwner: string; customerEnvironment: "sandbox" | "live" }> {
  if (!userId || !customerId) throw new Error("Customer ownership requires reconciliation");
  const customer = await stripe.customers.retrieve(customerId);
  if (
    !("metadata" in customer) ||
    customer.id !== customerId ||
    customer.metadata?.["userId"] !== userId ||
    customer.livemode !== (environment === "live")
  ) {
    throw new Error("Customer ownership requires reconciliation");
  }
  return {
    customerOwner: customer.metadata["userId"],
    customerEnvironment: customer.livemode ? "live" : "sandbox",
  };
}

export async function createVerifiedBillingPortal(
  stripe: BillingProvider,
  userId: string,
  customerId: string,
  environment: "sandbox" | "live",
  returnUrl: string,
): Promise<{ url: string }> {
  await verifyCheckoutCustomer(stripe, userId, customerId, environment);
  return stripe.billingPortal.sessions.create({ customer: customerId, return_url: returnUrl });
}
