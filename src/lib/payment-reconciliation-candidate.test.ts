import { describe, expect, it, vi } from "vitest";
import {
  reconcileRentSubscription,
  type ProviderSnapshot,
  type ReconciliationEvent,
} from "./payment-reconciliation-candidate";

const now = new Date("2026-12-14T00:00:00Z");
const event: ReconciliationEvent = {
  environment: "live",
  eventId: "evt_test",
  subscriptionId: "sub_test",
};
const snapshot: ProviderSnapshot = {
  environment: "live",
  subscriptionId: "sub_test",
  userId: "test-user",
  kind: "rent",
  status: "canceled",
  periodEnd: now.getTime() / 1000 + 3600,
  cancelAtPeriodEnd: true,
  items: [
    { lookup: "rent_stream_base_monthly", quantity: 1 },
    { lookup: "rent_extra_country_monthly", quantity: 3 },
    { lookup: "rent_no_sponsor_box_monthly", quantity: 1 },
  ],
};

describe("isolated subscription reconciliation", () => {
  it("preserves paid-period access and purchased features", async () => {
    const store = { begin: vi.fn(async () => "1"), apply: vi.fn(async () => true) };
    const provider = vi.fn(async () => snapshot);
    await expect(reconcileRentSubscription(event, provider, store, now)).resolves.toBe("applied");
    expect(provider).toHaveBeenCalledWith(event);
    expect(store.apply).toHaveBeenCalledWith({
      ...event,
      generation: "1",
      userId: "test-user",
      entitlement: {
        active: true,
        expires_at: "2026-12-14T01:00:00.000Z",
        max_countries: 4,
        all_countries: false,
        ai_presenter: false,
        no_sponsor_box: true,
      },
    });
  });

  it("does not persist a receipt when the provider fails", async () => {
    const store = { begin: vi.fn(async () => "1"), apply: vi.fn(async () => true) };
    const provider = vi.fn(async () => {
      throw new Error("Provider unavailable");
    });
    await expect(reconcileRentSubscription(event, provider, store, now)).rejects.toThrow(
      "Provider unavailable",
    );
    expect(store.apply).not.toHaveBeenCalled();
  });

  it("rejects the wrong provider environment or subscription before persistence", async () => {
    const store = { begin: vi.fn(async () => "1"), apply: vi.fn(async () => true) };
    for (const invalid of [
      { ...snapshot, environment: "sandbox" as const },
      { ...snapshot, subscriptionId: "sub_other" },
    ]) {
      await expect(
        reconcileRentSubscription(event, async () => invalid, store, now),
      ).rejects.toThrow("Provider subscription identity mismatch");
    }
    expect(store.apply).not.toHaveBeenCalled();
  });

  it("reports duplicate receipts without a second successful application", async () => {
    const store = { begin: vi.fn(async () => "2"), apply: vi.fn(async () => false) };
    await expect(reconcileRentSubscription(event, async () => snapshot, store, now)).resolves.toBe(
      "duplicate",
    );
  });
});
