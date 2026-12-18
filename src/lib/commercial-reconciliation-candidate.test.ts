import { describe, expect, it, vi } from "vitest";
import { reconcileCommercialSubscription } from "./commercial-reconciliation-candidate";

const now = new Date("2026-12-14T00:00:00Z");
const event = { environment: "live" as const, eventId: "evt_a", subscriptionId: "sub_a" };
const raw = {
  id: "sub_a",
  livemode: true,
  customer: "cus_a",
  status: "active",
  metadata: { userId: "user-a" },
  cancel_at_period_end: false,
  items: { data: [{ price: { id: "price_a", lookup_key: "supporter_monthly" } }] },
};
const makeStore = () => ({
  begin: vi.fn(async () => "1"),
  apply: vi.fn(async () => true),
});

describe("commercial reconciliation candidate", () => {
  it("preserves sponsorship plan and past-due access", async () => {
    const store = makeStore();
    const retrieve = vi.fn(async () => ({ ...raw, status: "past_due" }));
    const result = await reconcileCommercialSubscription(event, "sponsor", retrieve, store, now);
    expect(result).toBe("applied");
    expect(retrieve).toHaveBeenCalledWith(event);
    expect(store.apply).toHaveBeenCalledWith(
      event,
      "1",
      "user-a",
      expect.objectContaining({ active: true, sponsorPlan: "supporter", customerId: "cus_a" }),
    );
  });

  it("preserves legacy report access through the paid period after cancellation", async () => {
    const store = makeStore();
    const report = {
      ...raw,
      status: "canceled",
      metadata: { userId: "user-a", kind: "report_sub", edition: "uk" },
      items: { data: [{ price: { id: "price_legacy", lookup_key: "report_uk_monthly" } }] },
      current_period_end: now.getTime() / 1000 + 3600,
    };
    await reconcileCommercialSubscription(event, "report_sub", async () => report, store, now);
    expect(store.apply).toHaveBeenCalledWith(
      event,
      "1",
      "user-a",
      expect.objectContaining({ active: true, edition: "uk" }),
    );
    await reconcileCommercialSubscription(
      event,
      "report_sub",
      async () => report,
      store,
      new Date(now.getTime() + 7200000),
    );
    expect(store.apply).toHaveBeenLastCalledWith(
      event,
      "1",
      "user-a",
      expect.objectContaining({ active: false }),
    );
  });

  it("rejects mismatched or malformed provider responses without applying them", async () => {
    const store = makeStore();
    for (const response of [
      { ...raw, livemode: false },
      { ...raw, id: "sub_other" },
      { ...raw, status: "unknown" },
      { ...raw, items: { data: [] } },
      { ...raw, metadata: { userId: "user-a", kind: "rent" } },
    ]) {
      await expect(
        reconcileCommercialSubscription(event, "sponsor", async () => response, store, now),
      ).rejects.toThrow();
    }
    expect(store.apply).not.toHaveBeenCalled();
  });

  it("rejects unrelated or wrong-edition report subscription prices", async () => {
    const store = makeStore();
    for (const lookup_key of ["supporter_monthly", "report_global_monthly", "report_uk_daily"]) {
      const report = {
        ...raw,
        metadata: { userId: "user-a", kind: "report_sub", edition: "uk" },
        items: { data: [{ price: { id: "price_a", lookup_key } }] },
      };
      await expect(
        reconcileCommercialSubscription(event, "report_sub", async () => report, store, now),
      ).rejects.toThrow("Commercial subscription kind mismatch");
    }
    expect(store.apply).not.toHaveBeenCalled();
  });

  it("propagates provider failure without consuming the receipt", async () => {
    const store = makeStore();
    const retrieve = async () => {
      throw new Error("Provider unavailable");
    };
    await expect(
      reconcileCommercialSubscription(event, "sponsor", retrieve, store, now),
    ).rejects.toThrow("Provider unavailable");
    expect(store.apply).not.toHaveBeenCalled();
  });

  it("reports a committed duplicate instead of applying another effect", async () => {
    const store = makeStore();
    store.apply.mockResolvedValue(false);
    const result = await reconcileCommercialSubscription(
      event,
      "sponsor",
      async () => raw,
      store,
      now,
    );
    expect(result).toBe("duplicate");
  });
});
