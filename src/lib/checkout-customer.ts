import type Stripe from "stripe";

type CustomerIdentity = Pick<Stripe.Customer, "id" | "metadata">;
interface CustomerPage {
  data: CustomerIdentity[];
  has_more: boolean;
}
interface Customers {
  search(params: Stripe.CustomerSearchParams): Promise<CustomerPage>;
  list(params: Stripe.CustomerListParams): Promise<CustomerPage>;
  create(params: Stripe.CustomerCreateParams): Promise<CustomerIdentity>;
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
  const created = await stripe.customers.create({
    ...(email && { email }),
    metadata: { userId },
  });
  if (!created.id || created.metadata?.["userId"] !== userId) {
    throw new Error("Customer ownership requires reconciliation");
  }
  return created.id;
}
