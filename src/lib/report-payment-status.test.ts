import { describe, expect, it } from "vitest";
import { isSettledReportPayment } from "./report-payment-status";

describe("report payment settlement", () => {
  it("rejects missing, unknown and non-paid statuses", () => {
    for (const status of [undefined, null, "", "unexpected", "unpaid", "no_payment_required"]) {
      expect(isSettledReportPayment(status)).toBe(false);
    }
  });

  it("accepts confirmed paid checkout sessions", () => {
    expect(isSettledReportPayment("paid")).toBe(true);
  });
});
