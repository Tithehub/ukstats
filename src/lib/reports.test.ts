import { describe, expect, it } from "vitest";
import {
  canDownload,
  hasDailyReportPurchase,
  isReportPriceId,
  kindsFor,
  REPORT_PRICES,
  savingPercent,
} from "./reports";

const now = new Date("2026-11-07T12:00:00Z");

describe("report prices", () => {
  it("one combined report: daily 75p, weekly £2.49, monthly £9.99, yearly £99", () => {
    expect(REPORT_PRICES.report_combined_daily.pence).toBe(75);
    expect(REPORT_PRICES.report_combined_weekly.pence).toBe(249);
    expect(REPORT_PRICES.report_combined_monthly.pence).toBe(999);
    expect(REPORT_PRICES.report_combined_yearly.pence).toBe(9900);
    expect(Object.keys(REPORT_PRICES)).toHaveLength(4);
  });
  it("accepts only own catalogue entries, not inherited object properties", () => {
    for (const id of ["constructor", "toString", "__proto__", "report_uk_daily", null]) {
      expect(isReportPriceId(id)).toBe(false);
    }
    for (const id of Object.keys(REPORT_PRICES)) {
      expect(isReportPriceId(id)).toBe(true);
    }
  });
  it("savings versus buying every day", () => {
    expect(savingPercent("report_combined_weekly")).toBe(53);
    expect(savingPercent("report_combined_monthly")).toBe(56);
    expect(savingPercent("report_combined_yearly")).toBe(64);
  });
});

describe("report access", () => {
  it("prevents repeat checkout for retired UK and global daily purchases", () => {
    for (const edition of ["uk", "global"]) {
      const purchases = [{ edition, report_date: "2026-11-07" }];
      expect(hasDailyReportPurchase(purchases, "2026-11-07")).toBe(true);
      expect(hasDailyReportPurchase(purchases, "2026-11-08")).toBe(false);
    }
    expect(hasDailyReportPurchase([], "2026-11-07")).toBe(false);
    expect(
      hasDailyReportPurchase([{ edition: "unknown", report_date: "2026-11-07" }], "2026-11-07"),
    ).toBe(false);
  });
  it("a single-day purchase unlocks only that day", () => {
    const p = [{ edition: "global" as const, report_date: "2026-11-07" }];
    expect(canDownload({ edition: "global", kind: "daily", date: "2026-11-07" }, p, [], now)).toBe(
      true,
    );
    expect(canDownload({ edition: "global", kind: "daily", date: "2026-11-06" }, p, [], now)).toBe(
      false,
    );
    expect(canDownload({ edition: "global", kind: "weekly", date: "2026-11-07" }, p, [], now)).toBe(
      false,
    );
  });
  it("old UK-only buyers and subscribers get the combined report", () => {
    const p = [{ edition: "uk" as const, report_date: "2026-11-07" }];
    expect(canDownload({ edition: "global", kind: "daily", date: "2026-11-07" }, p, [], now)).toBe(
      true,
    );
    const sub = {
      edition: "uk" as const,
      status: "active",
      current_period_start: null,
      current_period_end: "2026-11-30T00:00:00Z",
    };
    expect(
      canDownload({ edition: "global", kind: "monthly", date: "2026-11-01" }, [], [sub], now),
    ).toBe(true);
  });
  it("subscribers keep access until the paid period ends, even after cancelling", () => {
    const sub = {
      edition: "global" as const,
      status: "canceled",
      current_period_start: null,
      current_period_end: "2026-11-30T00:00:00Z",
    };
    expect(
      canDownload({ edition: "global", kind: "monthly", date: "2026-11-01" }, [], [sub], now),
    ).toBe(true);
    expect(
      canDownload(
        { edition: "global", kind: "daily", date: "2026-11-07" },
        [],
        [sub],
        new Date("2026-12-01"),
      ),
    ).toBe(false);
  });
});

describe("schedule", () => {
  it("weekly on Mondays and monthly on the 1st", () => {
    expect(kindsFor("2026-11-02")).toEqual(["daily", "weekly"]);
    expect(kindsFor("2026-12-01")).toEqual(["daily", "monthly"]);
    expect(kindsFor("2026-11-07")).toEqual(["daily"]);
  });
});

import { debtPanel } from "./report-pdf";
import type { Metric } from "./uk-stats";
describe("UK debt panel", () => {
  const m = (o: Partial<Metric>) =>
    ({
      id: "uk-national-debt",
      value: "£2,900bn",
      period: "September 2026",
      asOf: "2026-10-21",
      nextDue: "2026-11-21",
      source: "ONS",
      sourceUrl: "https://ons.gov.uk",
      change: { label: "+£20bn", dir: "up" },
      ...o,
    }) as Metric;
  it("copies the published debt figure and counts its age in days", () => {
    const d = debtPanel([m({})], "2026-11-11");
    expect(d.value).toBe("£2,900bn");
    expect(d.ageDays).toBe(21);
    expect(d.next).toBe("2026-11-21");
  });
  it("shows no value when ONS has no figure", () => {
    const d = debtPanel([m({ value: null })], "2026-11-11");
    expect(d.value).toBeNull();
    expect(d.ageDays).toBeNull();
    expect(d.change).toBeNull();
  });
});
describe("UK debt change wording", () => {
  it("spells out the direction instead of an arrow symbol", () => {
    const d = debtPanel(
      [
        {
          id: "uk-national-debt",
          value: "£3,005bn",
          period: "2026 SEP",
          asOf: "2026-10-20",
          nextDue: null,
          source: "ONS",
          sourceUrl: "x",
          change: { label: "▲ 23.8bn vs previous", dir: "up" },
        } as Metric,
      ],
      "2026-11-11",
    );
    expect(d.change).toBe("Up £23.8bn vs previous");
  });
});

describe("one-day reports on sale", () => {
  it("sells today's report and built days only, never a day with no report", async () => {
    const { dailyReportOnSale } = await import("./reports");
    const built = [
      { kind: "daily", report_date: "2026-12-22" },
      { kind: "weekly", report_date: "2026-12-21" },
    ];
    expect(dailyReportOnSale("2026-12-27", "2026-12-27", built)).toBe(true);
    expect(dailyReportOnSale("2026-12-22", "2026-12-27", built)).toBe(true);
    expect(dailyReportOnSale("2026-12-24", "2026-12-27", built)).toBe(false);
    expect(dailyReportOnSale("2026-12-21", "2026-12-27", built)).toBe(false);
  });
});
