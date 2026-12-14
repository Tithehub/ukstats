import { describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import { stripeCheckoutAdapter } from "./stripe-checkout-candidate";

const response = {
  id: "cs_synthetic",
  livemode: false,
  metadata: { checkout_reservation_id: "reservation" },
  status: "open",
  client_secret: "synthetic",
} satisfies Pick<
  Stripe.Checkout.Session,
  "id" | "livemode" | "metadata" | "status" | "client_secret"
>;

function fixture() {
  const create = vi.fn(async () => response);
  const retrieve = vi.fn(async () => response);
  const getSessions = vi.fn(() => ({ create, retrieve }));
  return { create, retrieve, getSessions, adapter: stripeCheckoutAdapter(getSessions) };
}

describe("isolated Stripe SDK checkout adapter", () => {
  it("uses the selected environment, stable key and trusted reservation metadata", async () => {
    const { adapter, create, getSessions } = fixture();
    await expect(
      adapter.create("sandbox", { metadata: { userId: "user" } }, "stable", "reservation"),
    ).resolves.toMatchObject({ id: "cs_synthetic", reservationId: "reservation" });
    expect(getSessions).toHaveBeenCalledWith("sandbox");
    expect(create).toHaveBeenCalledWith(
      { metadata: { userId: "user", checkout_reservation_id: "reservation" } },
      { idempotencyKey: "stable" },
    );
  });

  it("rejects incorrect mode, missing metadata and mismatched reservation", async () => {
    const { adapter, create } = fixture();
    for (const invalid of [
      { ...response, livemode: true },
      { ...response, metadata: null },
      { ...response, metadata: { checkout_reservation_id: "other" } },
    ]) {
      create.mockResolvedValueOnce(invalid);
      await expect(adapter.create("sandbox", {}, "stable", "reservation")).rejects.toThrow();
    }
  });

  it("retrieves a known session and rejects a different returned identity", async () => {
    const { adapter, retrieve } = fixture();
    await expect(adapter.retrieve("sandbox", response.id)).resolves.toMatchObject({
      id: response.id,
    });
    expect(retrieve).toHaveBeenCalledWith(response.id);
    retrieve.mockResolvedValueOnce({ ...response, id: "cs_other" });
    await expect(adapter.retrieve("sandbox", response.id)).rejects.toThrow("session mismatch");
  });

  it("propagates an ambiguous provider failure without creating another session", async () => {
    const { adapter, create } = fixture();
    create.mockRejectedValueOnce(new Error("response lost"));
    await expect(adapter.create("sandbox", {}, "stable", "reservation")).rejects.toThrow(
      "response lost",
    );
    expect(create).toHaveBeenCalledTimes(1);
  });
});
