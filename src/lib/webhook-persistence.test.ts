import { describe, expect, it, vi } from "vitest";
import { checkedWebhookQuery, reportCancellationIdentity } from "./webhook-persistence";

describe("payment webhook persistence", () => {
  it("rejects resolved database errors before acknowledging a payment", async () => {
    const acknowledge = vi.fn();
    const failure = { message: "synthetic database failure" };
    const process = async () => {
      await checkedWebhookQuery(Promise.resolve({ data: null, error: failure }));
      acknowledge();
    };
    await expect(process()).rejects.toThrow("Payment webhook database operation failed");
    expect(acknowledge).not.toHaveBeenCalled();
  });

  it("preserves successful reads and writes without returned rows", async () => {
    const row = { id: "synthetic" };
    await expect(checkedWebhookQuery(Promise.resolve({ data: row, error: null }))).resolves.toBe(
      row,
    );
    await expect(
      checkedWebhookQuery(Promise.resolve({ data: null, error: null })),
    ).resolves.toBeNull();
  });
});

describe("report cancellation identity", () => {
  it("preserves all ownership dimensions without relying on subscription items", () => {
    expect(reportCancellationIdentity("sub_a", "cus_a", "user-a", "live")).toEqual({
      subscriptionId: "sub_a",
      customerId: "cus_a",
      userId: "user-a",
      environment: "live",
    });
  });

  it("rejects missing ownership identifiers", () => {
    expect(() => reportCancellationIdentity("sub_a", "", "user-a", "live")).toThrow(
      "Report cancellation identity requires reconciliation",
    );
  });
});
