import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyWebhook } from "./stripe.server";

const secret = "synthetic-webhook-test-secret";
const now = 1800000000;
const body = JSON.stringify({
  type: "checkout.session.completed",
  livemode: false,
  data: { object: {} },
});

function signedRequest(timestamp: string, signingSecret = secret, payload = body) {
  const signature = createHmac("sha256", signingSecret)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  return new Request("https://example.test/webhook", {
    method: "POST",
    headers: { "stripe-signature": `t=${timestamp},v1=${signature}` },
    body: payload,
  });
}

describe("Stripe webhook timestamp validation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("rejects signed malformed timestamps instead of skipping the age check", async () => {
    vi.stubEnv("PAYMENTS_SANDBOX_WEBHOOK_SECRET", secret);
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    for (const timestamp of ["invalid", "1.8e9", "1800000000.0"]) {
      await expect(verifyWebhook(signedRequest(timestamp), "sandbox")).rejects.toThrow(
        "Invalid webhook timestamp",
      );
    }
  });

  it("preserves valid signatures and rejects stale or future timestamps", async () => {
    vi.stubEnv("PAYMENTS_SANDBOX_WEBHOOK_SECRET", secret);
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    await expect(verifyWebhook(signedRequest(String(now)), "sandbox")).resolves.toEqual(
      JSON.parse(body),
    );
    for (const timestamp of [now - 301, now + 301]) {
      await expect(verifyWebhook(signedRequest(String(timestamp)), "sandbox")).rejects.toThrow(
        "Webhook timestamp too old",
      );
    }
  });

  it("does not accept a sandbox signature in the live environment", async () => {
    vi.stubEnv("PAYMENTS_LIVE_WEBHOOK_SECRET", "different-synthetic-secret");
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    await expect(verifyWebhook(signedRequest(String(now)), "live")).rejects.toThrow(
      "Invalid webhook signature",
    );
  });

  it("rejects a validly signed event routed to the wrong payment environment", async () => {
    vi.stubEnv("PAYMENTS_LIVE_WEBHOOK_SECRET", secret);
    vi.stubEnv("PAYMENTS_SANDBOX_WEBHOOK_SECRET", secret);
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    const liveBody = JSON.stringify({ ...JSON.parse(body), livemode: true });
    await expect(verifyWebhook(signedRequest(String(now)), "live")).rejects.toThrow(
      "Webhook environment mismatch",
    );
    await expect(
      verifyWebhook(signedRequest(String(now), secret, liveBody), "sandbox"),
    ).rejects.toThrow("Webhook environment mismatch");
    await expect(
      verifyWebhook(signedRequest(String(now), secret, liveBody), "live"),
    ).resolves.toEqual(JSON.parse(liveBody));
  });

  it("rejects missing or non-boolean mode values even with a valid signature", async () => {
    vi.stubEnv("PAYMENTS_SANDBOX_WEBHOOK_SECRET", secret);
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    for (const livemode of [undefined, null, "false", 0]) {
      const payload = JSON.stringify({ ...JSON.parse(body), livemode });
      await expect(
        verifyWebhook(signedRequest(String(now), secret, payload), "sandbox"),
      ).rejects.toThrow("Webhook environment mismatch");
    }
  });

  it("rejects signed malformed event envelopes before dispatch", async () => {
    vi.stubEnv("PAYMENTS_SANDBOX_WEBHOOK_SECRET", secret);
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    for (const invalid of [
      { livemode: false },
      { livemode: false, type: "", data: { object: {} } },
      { livemode: false, type: 123, data: { object: {} } },
      { livemode: false, type: "checkout.session.completed", data: {} },
      { livemode: false, type: "checkout.session.completed", data: { object: null } },
      { livemode: false, type: "checkout.session.completed", data: { object: [] } },
    ]) {
      await expect(
        verifyWebhook(signedRequest(String(now), secret, JSON.stringify(invalid)), "sandbox"),
      ).rejects.toThrow("Invalid webhook event envelope");
    }
  });

  it("accepts a valid signature during rotation and rejects malformed hex signatures", async () => {
    vi.stubEnv("PAYMENTS_SANDBOX_WEBHOOK_SECRET", secret);
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    const request = signedRequest(String(now));
    const signature = request.headers.get("stripe-signature")!;
    request.headers.set("stripe-signature", signature + ",v1=invalid,v1=" + "0".repeat(64));
    await expect(verifyWebhook(request, "sandbox")).resolves.toEqual(JSON.parse(body));

    const invalid = signedRequest(String(now));
    invalid.headers.set("stripe-signature", `t=${now},v1=${"z".repeat(64)}`);
    await expect(verifyWebhook(invalid, "sandbox")).rejects.toThrow("Invalid webhook signature");
  });
});
