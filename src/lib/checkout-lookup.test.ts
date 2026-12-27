import { describe, expect, it, vi } from "vitest";
import { checkedCheckoutCount, checkedCheckoutValue } from "./checkout-lookup";

describe("checkout eligibility lookups", () => {
  it("blocks checkout on a failed purchase lookup", () => {
    const createCheckout = vi.fn();
    expect(() => {
      checkedCheckoutValue({ data: null, error: { message: "database unavailable" } });
      createCheckout();
    }).toThrow("Unable to verify checkout eligibility");
    expect(createCheckout).not.toHaveBeenCalled();
  });

  it("preserves valid empty and populated lookup results", () => {
    const purchases = [{ id: "existing" }];
    expect(checkedCheckoutValue({ data: [], error: null })).toEqual([]);
    expect(checkedCheckoutValue({ data: null, error: null })).toBeNull();
    expect(checkedCheckoutValue({ data: purchases, error: null })).toBe(purchases);
  });

  it("rejects failed or missing capacity counts but accepts zero", () => {
    expect(() => checkedCheckoutCount({ count: 0, error: "timeout" })).toThrow();
    expect(() => checkedCheckoutCount({ count: null, error: null })).toThrow();
    expect(checkedCheckoutCount({ count: 0, error: null })).toBe(0);
    expect(checkedCheckoutCount({ count: 10, error: null })).toBe(10);
  });
});
