import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  AMOUNTS,
  BUYING_NOTE,
  catalogue,
  FEED,
  GUIDE_PAGES,
  llmsTxt,
  METRIC_FIELDS,
  openApi,
} from "@/lib/ai-discovery";
import { API_TIERS } from "@/lib/institutional";
import { PRODUCTS } from "@/lib/products";
import { gbp as reportGbp } from "@/lib/reports";
import { gbp } from "@/lib/rent-pricing";

const tree = readFileSync("src/routeTree.gen.ts", "utf8");
const list = catalogue();

describe("price list for AI assistants", () => {
  it("lists every product with the price wording and buying route of the sales pages", () => {
    expect(list.products.map((p) => p.id)).toEqual(PRODUCTS.map((p) => p.id));
    for (const p of PRODUCTS) {
      const row = list.products.find((x) => x.id === p.id)!;
      expect(row.price).toBe(p.price);
      expect(row.how_to_buy).toBe(p.buy === "checkout" ? "online_checkout" : "quote_request");
      expect(row.url).toBe(`https://ukstats.co.uk${p.to}`);
    }
  });
  it("gives each price as a number that matches the wording beside it", () => {
    expect(Object.keys(AMOUNTS).sort()).toEqual(PRODUCTS.map((p) => p.id).sort());
    for (const p of list.products) {
      expect(p.amounts.length, p.id).toBeGreaterThan(0);
      const text = p.price.replace(/,/g, "");
      for (const a of p.amounts)
        expect(
          text.includes(gbp(a.pence).replace(/,/g, "")) || text.includes(reportGbp(a.pence)),
          `${p.id} ${a.pence}`,
        ).toBe(true);
    }
  });
  it("never offers the £49 Personal feed as commercial, and starts commercial use at Professional", () => {
    const tiers = Object.fromEntries(list.data_feed_tiers.map((t) => [t.id, t]));
    expect(list.data_feed_tiers.map((t) => t.id)).toEqual(API_TIERS.map((t) => t.id));
    expect(tiers["personal"]).toMatchObject({ price: "£49/month", commercial_use: false });
    expect(tiers["free"]).toMatchObject({ price: "£0", commercial_use: false, how_to_buy: "none" });
    expect(tiers["professional"]).toMatchObject({ price: "£149/month", commercial_use: true });
    expect(tiers["team"]).toMatchObject({ price: "£349/month", commercial_use: true });
  });
  it("says plainly that nothing can be bought automatically, and keeps licensing quote-only", () => {
    expect(list.buying).toMatchObject({ automated_purchase: false, note: BUYING_NOTE });
    expect(BUYING_NOTE).toContain("No payment is ever taken through this feed");
    for (const row of [...list.licensing, ...list.bespoke_work])
      expect(row.how_to_buy).toBe("quote_request");
    expect(JSON.stringify(list)).not.toMatch(/api[_ ]?key|token|secret/i);
  });
});

describe("guide for AI assistants", () => {
  const text = llmsTxt();
  it("opens with the title and summary and states the no-estimate rule and attribution", () => {
    expect(text.startsWith("# UKStats\n\n> ")).toBe(true);
    expect(text).toContain("Nothing is estimated, modelled or interpolated");
    expect(text).toContain("via UKStats (ukstats.co.uk)");
    expect(text).toContain(BUYING_NOTE);
  });
  it("links only pages that exist and keeps political and account pages out", () => {
    for (const g of GUIDE_PAGES)
      for (const [path] of g.links) {
        expect(tree.includes(`'${path}'`), path).toBe(true);
        expect(text).toContain(`(https://ukstats.co.uk${path})`);
      }
    expect(text).not.toMatch(/restore|my-pages|sponsor-dashboard|aim-high/i);
  });
});

describe("data feed description", () => {
  const api = openApi();
  it("describes only addresses that have a handler", () => {
    for (const path of Object.keys(api.paths)) {
      const file = path
        .replace("/api/public/v1/", "")
        .replace(/\{(\w+)\}/g, "$$$1")
        .replace("openapi.json", "openapi[.]json");
      const flat = file.replace(/\/(?=[^/]*$)/, ".").replace("countries.", "countries/");
      expect(
        existsSync(`src/routes/api/public/v1/${file}.ts`) ||
          existsSync(`src/routes/api/public/v1/${flat}.ts`) ||
          existsSync(`src/routes/api/public/v1/${file.replace(/\/history\//, ".history.")}.ts`),
        path,
      ).toBe(true);
    }
    expect(Object.keys(api.paths)).toContain(`${FEED}/metrics`);
  });
  it("documents every field the UK feed returns", () => {
    expect(Object.keys(api.components.schemas.Figure.properties)).toEqual([...METRIC_FIELDS]);
  });
});
