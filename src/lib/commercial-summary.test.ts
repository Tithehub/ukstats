import { describe, expect, it } from "vitest";
import { summarizeSubscriptions } from "./commercial-summary";

describe("commercial subscription estimates", () => {
  it("separates active, trial, overdue and ended records", () => {
    const row = (status: string, price_id = "supporter_monthly") => ({
      status,
      price_id,
      cancel_at_period_end: true,
    });
    expect(
      summarizeSubscriptions([
        row("active"),
        row("active", "unknown"),
        row("trialing"),
        row("past_due"),
        row("canceled"),
      ]),
    ).toEqual({
      active: 2,
      cancelling: 2,
      ended: 1,
      trialing: 1,
      trialMonthlyPence: 500,
      overdue: 1,
      overdueMonthlyPence: 500,
      monthlyPence: 500,
      unknownPlans: 1,
    });
  });
  it("returns zero for a genuinely empty collection", () => {
    expect(Object.values(summarizeSubscriptions([]))).toEqual(Array(9).fill(0));
  });
});
