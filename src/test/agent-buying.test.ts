import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCESS_PAGES, CHECKOUT_OPTIONS, prepareCheckout, quoteKindFor } from "@/lib/agent-buying";
import { catalogue } from "@/lib/ai-discovery";
import { PRODUCTS, SPONSOR_POUNDS } from "@/lib/products";
import { REPORT_PRICES } from "@/lib/reports";

const tree = readFileSync("src/routeTree.gen.ts", "utf8");
const TODAY = "2026-12-27";

describe("preparing a purchase for a buyer", () => {
  it("offers a link only for products already sold by card, at the price the checkout charges", () => {
    const card = PRODUCTS.filter((p) => p.buy === "checkout").map((p) => p.id);
    expect([...new Set(CHECKOUT_OPTIONS.map((o) => o.product))].sort()).toEqual(card.sort());
    for (const [id, plan] of Object.entries(REPORT_PRICES))
      expect(CHECKOUT_OPTIONS.find((o) => o.id === id)?.pence).toBe(plan.pence);
    for (const [id, pounds] of Object.entries(SPONSOR_POUNDS))
      expect(CHECKOUT_OPTIONS.find((o) => o.id === id)?.pence).toBe(pounds * 100);
  });
  it("returns the reports page link for the one-day report at 75p and never takes payment itself", () => {
    const r = prepareCheckout({ option: "report_combined_daily", date: "2026-12-20" }, TODAY);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({
      ok: true,
      checkout_url: "https://ukstats.co.uk/reports?buy=report_combined_daily&date=2026-12-20",
      amount: { pence: 75, per: "day" },
      opens: "card_payment",
      payment_taken_here: false,
    });
  });
  it("refuses a report dated after today, a malformed date, and a date on a subscription", () => {
    const err = (input: object) => prepareCheckout(input, TODAY).body["error"];
    expect(err({ option: "report_combined_daily", date: "2026-12-28" })).toBe("not_published");
    expect(err({ option: "report_combined_daily", date: "2026-02-30" })).toBe("bad_date");
    expect(err({ option: "report_combined_monthly", date: "2026-12-20" })).toBe("date_not_allowed");
  });
  it("sends quote-only products to the quote address instead of a checkout", () => {
    for (const p of PRODUCTS.filter((x) => x.buy === "enquiry")) {
      const r = prepareCheckout({ option: p.id }, TODAY);
      expect(r.status, p.id).toBe(409);
      expect(r.body).toMatchObject({ ok: false, error: "quote_only" });
    }
    expect(quoteKindFor("institutional")).toBe("Institutional licence");
    expect(quoteKindFor("api_small")).toBe("Data feed licence");
    expect(quoteKindFor("reports")).toBeNull();
  });
  it("tells sponsors their line is reviewed before it shows", () => {
    const r = prepareCheckout({ option: "sponsor_monthly" }, TODAY);
    expect(r.body).toMatchObject({ ok: true, amount: { pence: 1000, per: "month" } });
    expect(JSON.stringify(r.body)).toContain("reviewed by UKStats before it is shown");
  });
  it("lists the choices for a product id and for anything unknown, without inventing a link", () => {
    expect(prepareCheckout({ option: "reports" }, TODAY)).toMatchObject({ status: 400 });
    const unknown = prepareCheckout({ option: "<script>" }, TODAY);
    expect(unknown.status).toBe(404);
    expect(JSON.stringify(unknown.body)).not.toContain("checkout_url");
  });
  it("links only pages that exist, and the price list repeats the same options", () => {
    for (const path of [...Object.values(ACCESS_PAGES), ...CHECKOUT_OPTIONS.map((o) => o.path)])
      expect(tree.includes(`'${path.replace(/[?#].*$/, "")}'`), path).toBe(true);
    const list = catalogue();
    const listed = list.products.flatMap((p) =>
      "checkout_options" in p ? p.checkout_options : [],
    );
    expect(listed.map((o) => o.option).sort()).toEqual(CHECKOUT_OPTIONS.map((o) => o.id).sort());
  });
});
