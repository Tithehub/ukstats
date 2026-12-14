import { describe, expect, it, vi } from "vitest";
import {
  reconcileUnboundCheckout,
  type RecoveredSession,
} from "./checkout-recovery-candidate";

const reservation = {
  id: "reservation",
  environment: "sandbox" as const,
  customerId: "customer",
  userId: "user",
  lineItems: [{ price: "price_a", quantity: 2 }],
};
const session: RecoveredSession = {
  ...reservation,
  id: "session",
  reservationId: reservation.id,
  status: "complete",
  clientSecret: "secret",
};

describe("ambiguous checkout recovery candidate", () => {
  it("binds only the verified existing provider session and hides its secret", async () => {
    const retrieve = vi.fn(async () => session);
    const store = { bind: vi.fn(async () => session.id) };
    const result = await reconcileUnboundCheckout(reservation, session.id, retrieve, store);
    expect(retrieve).toHaveBeenCalledWith("sandbox", session.id);
    expect(store.bind).toHaveBeenCalledWith(reservation.id, "sandbox", session.id);
    expect(result.clientSecret).toBeNull();
  });

  it("rejects mismatched identity, customer, environment and purchased items", async () => {
    const store = { bind: vi.fn(async () => session.id) };
    for (const response of [
      { ...session, id: "other" },
      { ...session, reservationId: "other" },
      { ...session, userId: "other" },
      { ...session, customerId: "other" },
      { ...session, environment: "live" as const },
      { ...session, lineItems: [{ price: "price_a", quantity: 1 }] },
    ]) {
      await expect(
        reconcileUnboundCheckout(reservation, session.id, async () => response, store),
      ).rejects.toThrow("Unverified checkout recovery");
    }
    expect(store.bind).not.toHaveBeenCalled();
  });

  it("leaves the reservation unchanged when the authoritative lookup fails", async () => {
    const store = { bind: vi.fn(async () => session.id) };
    const retrieve = async () => {
      throw new Error("Provider unavailable");
    };
    await expect(
      reconcileUnboundCheckout(reservation, session.id, retrieve, store),
    ).rejects.toThrow("Provider unavailable");
    expect(store.bind).not.toHaveBeenCalled();
  });
});
