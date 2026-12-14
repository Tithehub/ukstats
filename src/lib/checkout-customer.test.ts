import { describe, expect, it, vi } from "vitest";
import { createVerifiedBillingPortal, resolveCheckoutCustomer } from "./checkout-customer";

type Customer = { id: string; metadata: Record<string, string> };
const owned = { id: "cus_owned", metadata: { userId: "user-a" } };
const page = (data: Customer[] = [], has_more = false) => ({ data, has_more });

function fixture() {
  const customers = {
    search: vi.fn(async () => page()),
    list: vi.fn(async () => page()),
    create: vi.fn(async () => owned),
    update: vi.fn(),
  };
  return { customers };
}

describe("commercial checkout customer ownership", () => {
  it("reuses an existing verified customer without changing metadata", async () => {
    const stripe = fixture();
    stripe.customers.search.mockResolvedValue(page([owned]));
    await expect(resolveCheckoutCustomer(stripe, "user-a", "a@example.test")).resolves.toBe(
      owned.id,
    );
    expect(stripe.customers.list).not.toHaveBeenCalled();
    expect(stripe.customers.create).not.toHaveBeenCalled();
    expect(stripe.customers.update).not.toHaveBeenCalled();
  });

  it("rejects a matching email belonging to another account or an unclaimed legacy customer", async () => {
    const legacyMetadata: Record<string, string>[] = [{ userId: "user-b" }, {}];
    for (const metadata of legacyMetadata) {
      const stripe = fixture();
      stripe.customers.list.mockResolvedValue(page([{ id: "cus_legacy", metadata }]));
      await expect(resolveCheckoutCustomer(stripe, "user-a", "a@example.test")).rejects.toThrow(
        "Customer ownership requires reconciliation",
      );
      expect(stripe.customers.update).not.toHaveBeenCalled();
      expect(stripe.customers.create).not.toHaveBeenCalled();
    }
  });

  it("rejects ambiguous search results, pagination and inconsistent metadata", async () => {
    for (const result of [
      page([owned, { ...owned, id: "cus_duplicate" }]),
      page([owned], true),
      page([{ ...owned, metadata: { userId: "user-b" } }]),
    ]) {
      const stripe = fixture();
      stripe.customers.search.mockResolvedValue(result);
      await expect(resolveCheckoutCustomer(stripe, "user-a")).rejects.toThrow(
        "Customer ownership requires reconciliation",
      );
      expect(stripe.customers.create).not.toHaveBeenCalled();
      expect(stripe.customers.list).not.toHaveBeenCalled();
    }
  });

  it("reuses an email lookup only when ownership is independently recorded", async () => {
    const stripe = fixture();
    stripe.customers.list.mockResolvedValue(page([owned]));
    await expect(resolveCheckoutCustomer(stripe, "user-a", "a@example.test")).resolves.toBe(
      owned.id,
    );
    expect(stripe.customers.create).not.toHaveBeenCalled();
  });

  it("creates a customer only after both lookups find no existing record", async () => {
    const stripe = fixture();
    await expect(resolveCheckoutCustomer(stripe, "user-a", "a@example.test")).resolves.toBe(
      owned.id,
    );
    expect(stripe.customers.create).toHaveBeenCalledWith(
      { metadata: { userId: "user-a" } },
      { idempotencyKey: "ukstats-customer-v1:user-a" },
    );
  });

  it("uses identical creation parameters and keys across concurrent email changes", async () => {
    const stripe = fixture();
    await Promise.all([
      resolveCheckoutCustomer(stripe, "user-a", "a@example.test"),
      resolveCheckoutCustomer(stripe, "user-a", "changed@example.test"),
    ]);
    expect(stripe.customers.create).toHaveBeenCalledTimes(2);
    for (const call of [1, 2]) {
      expect(stripe.customers.create).toHaveBeenNthCalledWith(
        call,
        { metadata: { userId: "user-a" } },
        { idempotencyKey: "ukstats-customer-v1:user-a" },
      );
    }
  });
});

describe("commercial billing portal ownership", () => {
  const customerId = "cus_owned";
  const userId = "user-a";
  const returnUrl = "https://ukstats.co.uk/reports";
  const customer = { id: customerId, metadata: { userId }, livemode: false };
  type PortalCustomer = Awaited<
    ReturnType<Parameters<typeof createVerifiedBillingPortal>[0]["customers"]["retrieve"]>
  >;
  const fixture = () => ({
    customers: { retrieve: vi.fn(async (): Promise<PortalCustomer> => customer) },
    billingPortal: { sessions: { create: vi.fn(async () => ({ url: "https://example.test" })) } },
  });

  it("opens the portal only for a verified customer in the selected environment", async () => {
    const stripe = fixture();
    await expect(
      createVerifiedBillingPortal(stripe, userId, customerId, "sandbox", returnUrl),
    ).resolves.toEqual({ url: "https://example.test" });
    expect(stripe.customers.retrieve).toHaveBeenCalledWith(customerId);
    expect(stripe.billingPortal.sessions.create).toHaveBeenCalledWith({
      customer: customerId,
      return_url: returnUrl,
    });
  });

  it("rejects deleted, mismatched, unclaimed or wrong-environment customer records", async () => {
    const records: PortalCustomer[] = [
      { id: customerId, deleted: true },
      { ...customer, id: "cus_other" },
      { ...customer, metadata: { userId: "user-b" } },
      { ...customer, metadata: {} },
      { ...customer, livemode: true },
    ];
    for (const record of records) {
      const stripe = fixture();
      stripe.customers.retrieve.mockResolvedValue(record);
      await expect(
        createVerifiedBillingPortal(stripe, userId, customerId, "sandbox", returnUrl),
      ).rejects.toThrow("Customer ownership requires reconciliation");
      expect(stripe.billingPortal.sessions.create).not.toHaveBeenCalled();
    }
  });

  it("fails closed when provider verification is unavailable", async () => {
    const stripe = fixture();
    stripe.customers.retrieve.mockRejectedValue(new Error("Provider unavailable"));
    await expect(
      createVerifiedBillingPortal(stripe, userId, customerId, "sandbox", returnUrl),
    ).rejects.toThrow("Provider unavailable");
    expect(stripe.billingPortal.sessions.create).not.toHaveBeenCalled();
  });
});
