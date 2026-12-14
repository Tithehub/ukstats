import { describe, expect, it } from "vitest";
import { reportCheckoutKey } from "./report-checkout-key";

const attempt = "12345678-1234-4123-8123-123456789abc";

describe("report checkout retry identity", () => {
  it("shares one provider key across repeated requests for the same attempt", () => {
    const keys = Array.from({ length: 20 }, () => reportCheckoutKey("user-a", "live", attempt));
    expect(new Set(keys).size).toBe(1);
    expect(reportCheckoutKey("user-a", "live", attempt.toUpperCase())).toBe(keys[0]);
  });

  it("isolates accounts, environments and deliberately new attempts", () => {
    const keys = [
      reportCheckoutKey("user-a", "live", attempt),
      reportCheckoutKey("user-b", "live", attempt),
      reportCheckoutKey("user-a", "sandbox", attempt),
      reportCheckoutKey("user-a", "live", "12345678-1234-4123-8123-123456789abd"),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("rejects malformed attempt IDs and ambiguous account identifiers", () => {
    expect(() => reportCheckoutKey("user-a", "live", "invalid")).toThrow(
      "Invalid checkout attempt",
    );
    expect(() => reportCheckoutKey("user:a", "live", attempt)).toThrow("Invalid user ID");
  });
});
