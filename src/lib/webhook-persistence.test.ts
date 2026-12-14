import { describe, expect, it, vi } from "vitest";
import { checkedWebhookQuery } from "./webhook-persistence";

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
