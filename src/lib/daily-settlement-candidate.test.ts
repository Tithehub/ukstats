import { describe, expect, it, vi } from "vitest";
import { settleDailyReport, type DailySettlement } from "./daily-settlement-candidate";

const reservation = {
  id: "reservation",
  environment: "sandbox" as const,
  userId: "user",
  customerId: "customer",
  lineItems: [{ price: "price_daily", quantity: 1 }],
};
const event = { id: "event", environment: "sandbox" as const, sessionId: "session" };
const paid: DailySettlement = {
  ...reservation,
  id: event.sessionId,
  reservationId: reservation.id,
  status: "complete",
  clientSecret: null,
  mode: "payment",
  paymentStatus: "paid",
  amount: 75,
  currency: "gbp",
};

describe("isolated daily report settlement", () => {
  it("retrieves the verified session before invoking atomic fulfillment", async () => {
    const retrieve = vi.fn(async () => paid);
    const fulfill = vi.fn(async () => true);
    await expect(settleDailyReport(event, reservation, retrieve, fulfill)).resolves.toBe(
      "fulfilled",
    );
    expect(retrieve).toHaveBeenCalledWith("sandbox", event.sessionId);
    expect(fulfill).toHaveBeenCalledWith(event, paid);
  });

  it("rejects unpaid, mismatched or underpaid sessions before claiming the event", async () => {
    const fulfill = vi.fn(async () => true);
    for (const invalid of [
      { ...paid, paymentStatus: "unpaid" },
      { ...paid, amount: 74 },
      { ...paid, currency: "usd" },
      { ...paid, customerId: "other" },
      { ...paid, reservationId: "other" },
      { ...paid, lineItems: [{ price: "other", quantity: 1 }] },
      { ...paid, lineItems: [{ price: "price_daily", quantity: 2 }] },
    ]) {
      await expect(
        settleDailyReport(event, reservation, async () => invalid, fulfill),
      ).rejects.toThrow("Unverified daily report settlement");
    }
    expect(fulfill).not.toHaveBeenCalled();
  });

  it("preserves replay semantics and propagates provider failure", async () => {
    const fulfill = vi.fn(async () => false);
    await expect(
      settleDailyReport(event, reservation, async () => paid, fulfill),
    ).resolves.toBe("duplicate");
    fulfill.mockClear();
    const retrieve = async () => {
      throw new Error("Provider unavailable");
    };
    await expect(settleDailyReport(event, reservation, retrieve, fulfill)).rejects.toThrow(
      "Provider unavailable",
    );
    expect(fulfill).not.toHaveBeenCalled();
  });
});
