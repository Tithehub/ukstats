import { describe, expect, it } from "vitest";
import { buildReportCheckoutParameters } from "./report-checkout-parameters-candidate";

const input = {
  priceId: "report_combined_daily",
  date: "2026-12-14",
  returnUrl: "https://ukstats.co.uk/reports",
};
const price = {
  id: "price_synthetic",
  lookupKey: input.priceId,
  currency: "gbp",
  amount: 75,
  active: true,
  interval: null,
  intervalCount: 1,
};
const build = (request = input, verified = price) =>
  buildReportCheckoutParameters(request, "user-a", "cus_a", verified, "2026-12-14");

describe("candidate report purchase parameters", () => {
  it("preserves the approved daily price and authenticated purchase metadata", () => {
    expect(build()).toMatchObject({
      line_items: [{ price: "price_synthetic", quantity: 1 }],
      mode: "payment",
      customer: "cus_a",
      metadata: {
        userId: "user-a",
        kind: "report",
        edition: "global",
        reportDate: "2026-12-14",
      },
    });
  });

  it("rejects mismatched prices, currency, intervals or inactive catalogue entries", () => {
    for (const invalid of [
      { ...price, amount: 1 },
      { ...price, currency: "usd" },
      { ...price, lookupKey: "report_combined_yearly" },
      { ...price, intervalCount: 2 },
      { ...price, active: false },
    ]) {
      expect(() => build(input, invalid)).toThrow("price or customer validation failed");
    }
  });

  it("rejects invalid dates, future daily reports and external return URLs", () => {
    for (const date of ["2026-02-30", "2026-12-15", "invalid"]) {
      expect(() => build({ ...input, date })).toThrow("Invalid report date");
    }
    expect(() => build({ ...input, returnUrl: "https://example.test" })).toThrow(
      "Invalid return URL",
    );
  });
});
