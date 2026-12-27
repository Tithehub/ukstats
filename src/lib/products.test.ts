import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { MONTHLY_PENCE, monthlyIncomePence, PRODUCTS, SPONSOR_POUNDS } from "./products";
import { SPONSOR_PRICE_IDS } from "./sponsor-plans";
import { AUDIENCE } from "./audience.data";
import { AUDIENCE_QUALITY } from "./audience-quality.data";

describe("product list", () => {
  it("shows the approved prices", () => {
    const price = (id: string) => PRODUCTS.find((p) => p.id === id)!.price;
    expect(price("supporter")).toBe("£5/month or £50/year");
    expect(price("sponsor")).toBe("£10/month or £100/year");
    expect(price("country")).toBe("£49/month");
    expect(price("network")).toBe("£99/month");
    expect(price("title")).toBe("£299/month");
    expect(price("stream")).toBe("from £9/month");
    expect(price("widgets")).toBe("£29/month");
    expect(price("dashboard")).toBe("£99/month");
    expect(price("api_small")).toBe("£149/month");
    expect(price("api_personal")).toBe("£49/month");
    expect(price("api_large")).toBe("£349/month");
    expect(price("institutional")).toBe("from £5,000/year, on application");
    expect(price("reports")).toBe("£0.75 a day, £2.49 a week, £9.99 a month or £99 a year");
  });
  it("covers every sponsorship plan the checkout accepts, at the price the plan cards show", () => {
    expect(Object.keys(SPONSOR_POUNDS).sort()).toEqual([...SPONSOR_PRICE_IDS].sort());
    const cards = readFileSync("src/components/sponsor/SponsorPlans.tsx", "utf8");
    for (const [frag] of [
      ["monthly: 5, yearly: 50"],
      ["monthly: 10, yearly: 100"],
      ["monthly: 299"],
      ["monthly: 99"],
      ["monthly: 49"],
    ])
      expect(cards.replace(/\s+/g, " ")).toContain(frag);
  });
  it("only products with an online checkout are marked as such", () => {
    expect(PRODUCTS.filter((p) => p.buy === "enquiry").map((p) => p.id)).toEqual([
      "institutional",
      "widgets",
      "dashboard",
      "api_personal",
      "api_small",
      "api_large",
    ]);
  });
  it("does not infer recurring value for one-off purchases or unpriced enterprise plans", () => {
    expect(monthlyIncomePence(["report_combined_daily", "enterprise_invoice", "stream"])).toBe(0);
    expect(monthlyIncomePence([])).toBe(0);
  });
  it("counts monthly income only from known plans", () => {
    expect(monthlyIncomePence(["supporter_monthly", "sponsor_yearly", "mystery_plan"])).toBe(
      500 + 833,
    );
    expect(MONTHLY_PENCE["report_combined_daily"]).toBeUndefined();
  });
});

describe("audience figures", () => {
  it("carry their period and source, and the breakdowns never exceed the total", () => {
    expect(AUDIENCE.from < AUDIENCE.to && AUDIENCE.to < AUDIENCE.readOn).toBe(true);
    expect(AUDIENCE.source.length).toBeGreaterThan(10);
    // The quality reading covers the same period and the same records, so every page quotes one set of figures.
    expect([AUDIENCE_QUALITY.from, AUDIENCE_QUALITY.to]).toEqual([AUDIENCE.from, AUDIENCE.to]);
    expect(Math.abs(AUDIENCE_QUALITY.visits - AUDIENCE.visits)).toBeLessThanOrEqual(5);
    // Parts never exceed the whole they are quoted against.
    expect(
      AUDIENCE_QUALITY.engaged + AUDIENCE_QUALITY.noActivity + AUDIENCE_QUALITY.knownAutomated,
    ).toBeLessThanOrEqual(AUDIENCE_QUALITY.visits);
    expect(AUDIENCE_QUALITY.uk.engaged).toBeLessThanOrEqual(
      Math.min(AUDIENCE_QUALITY.uk.visits, AUDIENCE_QUALITY.engaged),
    );
    expect(AUDIENCE_QUALITY.channels.reduce((t, [, v]) => t + v, 0)).toBe(
      AUDIENCE_QUALITY.visits - AUDIENCE_QUALITY.knownAutomated,
    );
    expect(AUDIENCE.countries.reduce((s, [, n]) => s + n, 0)).toBeLessThanOrEqual(AUDIENCE.visits);
    expect(AUDIENCE.devices.reduce((s, [, n]) => s + n, 0)).toBeLessThanOrEqual(AUDIENCE.visits);
  });
});

describe("prices quoted in page prompts", () => {
  it("match the product list", () => {
    const quoted: [string, string, string][] = [
      ["src/routes/embed.index.tsx", "£29 a month", "widgets"],
      ["src/routes/widget.tsx", "£29 a month", "widgets"],
      ["src/routes/create.tsx", "£99 a month", "dashboard"],
      ["src/routes/live.index.tsx", "from £9 a month", "stream"],
    ];
    for (const [file, words, id] of quoted) {
      expect(readFileSync(file, "utf8"), file).toContain(words);
      const pounds = words.match(/£(\d+)/)![1];
      expect(PRODUCTS.find((p) => p.id === id)!.price, id).toContain(`£${pounds}/month`);
    }
  });
});
