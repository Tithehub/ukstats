import { describe, expect, it, vi } from "vitest";
import {
  coordinateCheckout,
  type CheckoutProvider,
  type CheckoutRequest,
  type CheckoutSession,
  type CheckoutStore,
} from "./checkout-coordination-candidate";

const request: CheckoutRequest = {
  intentId: "attempt",
  userId: "user",
  environment: "sandbox",
  product: "report",
  scope: "report-1",
  parameters: { price: "synthetic" },
};
const session: CheckoutSession = {
  id: "session",
  environment: "sandbox",
  reservationId: "reservation",
  status: "open",
  clientSecret: "synthetic",
};
const clock = () => new Date("2026-12-14T12:00:00Z");

function fixtures(sessionId: string | null = null, createdAt = clock().toISOString()) {
  const store = {
    reserve: vi.fn(async () => ({
      id: "reservation",
      createdAt,
      sessionId,
      parameters: request.parameters,
    })),
    bind: vi.fn(async () => session.id),
    abandonExpired: vi.fn(async () => {}),
  } satisfies CheckoutStore;
  const provider = {
    create: vi.fn(async () => session),
    retrieve: vi.fn(async () => session),
  } satisfies CheckoutProvider;
  return { store, provider };
}

describe("isolated checkout coordination", () => {
  it("uses a durable reservation key rather than a browser attempt key", async () => {
    const { store, provider } = fixtures();
    await coordinateCheckout(request, store, provider, clock);
    expect(provider.create).toHaveBeenCalledWith(
      "sandbox",
      request.parameters,
      "checkout:sandbox:reservation",
      "reservation",
    );
    expect(store.bind).toHaveBeenCalledWith("reservation", "sandbox", "session");
  });

  it("sends the persisted discount allocation rather than the incoming parameters", async () => {
    const { store, provider } = fixtures();
    const parameters = { ...request.parameters, discounts: [{ coupon: "rent_founding_25" }] };
    store.reserve.mockResolvedValue({
      id: "reservation",
      createdAt: clock().toISOString(),
      sessionId: null,
      parameters,
    });
    await coordinateCheckout(request, store, provider, clock);
    expect(provider.create).toHaveBeenCalledWith(
      "sandbox",
      parameters,
      "checkout:sandbox:reservation",
      "reservation",
    );
  });

  it("retrieves a bound session without creating another session", async () => {
    const { store, provider } = fixtures("session");
    await coordinateCheckout(request, store, provider, clock);
    expect(provider.retrieve).toHaveBeenCalledWith("sandbox", "session");
    expect(provider.create).not.toHaveBeenCalled();
  });

  it("blocks an old unbound reservation instead of creating a new payment", async () => {
    const { store, provider } = fixtures(null, "2026-12-14T10:00:00Z");
    await expect(coordinateCheckout(request, store, provider, clock)).rejects.toThrow(
      "requires reconciliation",
    );
    expect(provider.create).not.toHaveBeenCalled();
    expect(store.abandonExpired).not.toHaveBeenCalled();
  });

  it("rejects a cross-environment provider response before binding", async () => {
    const { store, provider } = fixtures();
    provider.create.mockResolvedValue({ ...session, environment: "live" });
    await expect(coordinateCheckout(request, store, provider, clock)).rejects.toThrow(
      "identity mismatch",
    );
    expect(store.bind).not.toHaveBeenCalled();
  });

  it("releases only a confirmed expired session, not a completed payment", async () => {
    const { store, provider } = fixtures("session");
    provider.retrieve.mockResolvedValue({ ...session, status: "complete" });
    const complete = await coordinateCheckout(request, store, provider, clock);
    expect(complete.clientSecret).toBeNull();
    expect(store.abandonExpired).not.toHaveBeenCalled();
    provider.retrieve.mockResolvedValue({ ...session, status: "expired" });
    const expired = await coordinateCheckout(request, store, provider, clock);
    expect(expired.clientSecret).toBeNull();
    expect(store.abandonExpired).toHaveBeenCalledWith("reservation", "sandbox", "session");
  });
});
