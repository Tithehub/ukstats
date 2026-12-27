import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ACCESS_PAGES,
  CHECKOUT_OPTIONS,
  prepareAvailableCheckout,
  prepareCheckout,
  quoteKindFor,
  validDate,
} from "@/lib/agent-buying";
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

describe("report dates", () => {
  it("rejects impossible months and days without throwing", () => {
    for (const d of [
      "2026-13-01",
      "2026-00-10",
      "2026-12-32",
      "2026-12-00",
      "2026-02-30",
      "2026-04-31",
      "2026-99-99",
      "0000-00-00",
      "2026-1-1",
      "2026-12-27T00:00",
      "not-a-date",
      "",
    ])
      expect(validDate(d), d).toBe(false);
    expect(validDate("2026-12-27")).toBe(true);
  });
  it("accepts 29 February only in a leap year", () => {
    expect(validDate("2024-02-29")).toBe(true);
    expect(validDate("2028-02-29")).toBe(true);
    expect(validDate("2026-02-29")).toBe(false);
    expect(validDate("2100-02-29")).toBe(false);
    expect(validDate("2000-02-29")).toBe(true);
  });
  it("answers an impossible or future date with a clear refusal, never a link", () => {
    for (const date of ["2026-13-45", "2026-02-30", "2026-12-28", "2027-01-01", 20261220, {}]) {
      const r = prepareCheckout({ option: "report_combined_daily", date }, TODAY);
      expect(r.status, String(date)).toBe(400);
      expect(JSON.stringify(r.body)).not.toContain("checkout_url");
    }
  });
});

describe("only reports that exist get a payment link", () => {
  const built = async (d: string) => d === "2026-12-22";
  const ask = (date?: string, isBuilt = built) =>
    prepareAvailableCheckout({ option: "report_combined_daily", date }, TODAY, isBuilt);
  it("gives a link for a built day and for today, which is built on first download", async () => {
    expect((await ask("2026-12-22")).status).toBe(200);
    expect((await ask(TODAY)).status).toBe(200);
    expect((await ask()).status).toBe(200);
  });
  it("refuses a past day with no report (23–26 December were never built)", async () => {
    for (const d of ["2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2020-01-01"]) {
      const r = await ask(d);
      expect(r.status, d).toBe(409);
      expect(r.body).toMatchObject({ ok: false, error: "no_report" });
      expect(JSON.stringify(r.body)).not.toContain("checkout_url");
    }
  });
  it("gives no link when the archive cannot be read, and never asks it about a bad date", async () => {
    const down = async () => {
      throw new Error("down");
    };
    expect((await ask("2026-12-22", down)).status).toBe(503);
    let asked = 0;
    const counting = async () => (asked++, true);
    expect((await ask("2026-13-01", counting)).status).toBe(400);
    expect((await ask("2026-12-28", counting)).status).toBe(400);
    expect(asked).toBe(0);
  });
});

describe("the report checkout itself", () => {
  const src = readFileSync("src/lib/reports.functions.ts", "utf8");
  const handler = src.slice(src.indexOf("export const createReportCheckout"));
  it("checks a past day's report exists before any payment session is started", () => {
    const check = handler.indexOf("dailyReportBuilt(date)");
    const payment = handler.indexOf("createStripeClient(");
    expect(check).toBeGreaterThan(0);
    expect(payment).toBeGreaterThan(check);
    expect(handler.slice(check, payment)).toContain("No report was built for that day");
  });
});
