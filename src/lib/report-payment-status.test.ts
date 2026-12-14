import { describe, expect, it } from "vitest";
import { isSettledReportPayment } from "./report-payment-status";

describe("report payment settlement", () => {
  it("rejects missing, unknown and unpaid statuses", () => {
    for (const status of [undefined, null, "", "unexpected", "unpaid"]) {
      expect(isSettledReportPayment(status)).toBe(false);
    }
  });

  it("preserves paid and explicitly payment-exempt checkout sessions", () => {
    expect(isSettledReportPayment("paid")).toBe(true);
    expect(isSettledReportPayment("no_payment_required")).toBe(true);
  });
});
