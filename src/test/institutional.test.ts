import { describe, expect, it } from "vitest";
import { API_TIERS, LICENCE_TIERS, ON_APPLICATION, sponsorCeiling } from "@/lib/institutional";
import { PRODUCTS } from "@/lib/products";

describe("institutional offers", () => {
  it("prices the Developer data feed at the existing £49 a month and keeps the open feed free", () => {
    expect(API_TIERS.map((t) => t.id)).toEqual(["free", "developer", "commercial"]);
    expect(API_TIERS[0]?.price).toBe("£0");
    expect(API_TIERS[1]?.price).toBe("£49/month");
    expect(API_TIERS[1]?.price).toBe(PRODUCTS.find((p) => p.id === "api_small")?.price);
  });
  it("offers Starter, Organisation and Enterprise, with Enterprise priced on application", () => {
    expect(LICENCE_TIERS.map((t) => t.name)).toEqual(["Starter", "Organisation", "Enterprise"]);
    expect(LICENCE_TIERS[2]?.price).toBe(ON_APPLICATION);
  });
  it("lists the institutional sponsor on application, by enquiry, above the existing plans", () => {
    const p = PRODUCTS.find((x) => x.id === "institutional");
    expect(p).toMatchObject({ price: "Price on application", buy: "enquiry", group: "Sponsorship" });
    expect(PRODUCTS.some((x) => x.id === "supporter")).toBe(true);
    expect(PRODUCTS.some((x) => x.id === "title")).toBe(true);
  });
  it("works the sold-out ceiling out from the price list: 1 × £299, 10 × £99, £49 per country", () => {
    expect(sponsorCeiling(2)).toEqual({ title: 299, network: 990, country: 98, total: 1387 });
  });
});
