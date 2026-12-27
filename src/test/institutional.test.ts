import { describe, expect, it } from "vitest";
import {
  API_TIERS,
  BESPOKE,
  CEILING_LABEL,
  LEGACY_OPTIONS,
  LICENCE_TIERS,
  sponsorCeiling,
} from "@/lib/institutional";
import { PRODUCTS } from "@/lib/products";
import { isQuoteState, QUOTE_STATES, quoteStateLabel } from "@/lib/quote";

const tier = (list: typeof API_TIERS, id: string) => list.find((t) => t.id === id)!;

describe("fee model", () => {
  it("has four data feed tiers: Free £0, Personal £49, Professional £149, Team £349", () => {
    expect(API_TIERS.map((t) => `${t.name} ${t.price}`)).toEqual([
      "Free £0",
      "Personal £49/month",
      "Professional £149/month",
      "Team £349/month",
    ]);
  });
  it("marks £49 as non-commercial and £149 as the first commercial price", () => {
    const personal = tier(API_TIERS, "personal");
    expect(personal.flag).toBe("Non-commercial use only");
    expect(personal.points.join(" ")).not.toMatch(/commercial use permitted/i);
    expect(tier(API_TIERS, "professional").flag).toBe("First commercial tier");
    expect(tier(API_TIERS, "professional").points).toContain("Commercial use permitted");
    // No product on sale at £49 a month is described as commercial.
    for (const p of PRODUCTS.filter((x) => x.price === "£49/month" && x.id.startsWith("api")))
      expect(`${p.name} ${p.what}`).toMatch(/non-commercial/i);
  });
  it("publishes the yearly guide prices for licensing", () => {
    expect(LICENCE_TIERS.map((t) => `${t.name} ${t.price}`)).toEqual([
      "Starter from £1,800/year",
      "Organisation from £3,600/year",
      "Enterprise from £12,000/year",
      "Institutional sponsor from £5,000/year",
    ]);
    expect(tier(LICENCE_TIERS, "enterprise").flag).toBe("Quote only · typically £12,000–£25,000");
    expect(tier(LICENCE_TIERS, "sponsor").flag).toBe("On application");
    expect(tier(LICENCE_TIERS, "sponsor").points).toContain("Never placed adjacent to a figure");
  });
  it("prices bespoke work as the approved ranges", () => {
    expect(BESPOKE.map((b) => b.price)).toEqual([
      "£750–£1,200/day",
      "£1,500–£3,000/month",
      "£2,500–£5,000 for a six-month pilot",
    ]);
  });
  it("keeps the small-scale options at their existing prices", () => {
    expect(LEGACY_OPTIONS.map((o) => o.price)).toEqual([
      "£0.75 a day, £2.49 a week, £9.99 a month or £99 a year",
      "from £9/month, +£3/month per extra country",
      "£50/year",
      "£100/year",
    ]);
  });
  it("lists the institutional sponsor by enquiry, beside the existing plans", () => {
    const p = PRODUCTS.find((x) => x.id === "institutional");
    expect(p).toMatchObject({ buy: "enquiry", group: "Sponsorship" });
    expect(PRODUCTS.some((x) => x.id === "supporter")).toBe(true);
    expect(PRODUCTS.some((x) => x.id === "title")).toBe(true);
  });
  it("works the ceiling out from the price list and labels it as not income", () => {
    expect(sponsorCeiling(2)).toEqual({ title: 299, network: 990, country: 98, total: 1387 });
    expect(CEILING_LABEL).toBe(
      "Theoretical ceiling if every currently-offered slot sold at list price. This is not income and not a forecast.",
    );
  });
  it("moves a quote request through requested, quote sent, pilot active, licence active, licence expired", () => {
    expect(QUOTE_STATES.map(([, label]) => label)).toEqual([
      "Requested",
      "Quote sent",
      "Pilot active",
      "Licence active",
      "Licence expired",
    ]);
    expect(isQuoteState("pilot_active")).toBe(true);
    expect(isQuoteState("paid")).toBe(false);
    expect(quoteStateLabel("new")).toBe("Requested");
  });
});
