import { describe, expect, it, vi } from "vitest";
import { resolveCheckoutCustomer } from "./checkout-customer";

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
    expect(stripe.customers.create).toHaveBeenCalledWith({
      email: "a@example.test",
      metadata: { userId: "user-a" },
    });
  });
});
