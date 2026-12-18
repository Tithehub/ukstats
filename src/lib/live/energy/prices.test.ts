import { describe, expect, it } from "vitest";
import { energyCost } from "./energy-cost";
import { parseEurope, periodLabel } from "./europe-prices";
import {
  PRICE_SERIES,
  editionStatus,
  extremes,
  priceSeries,
  rangeAvailable,
  sliceRange,
} from "./prices";

describe("UK energy price history", () => {
  it("every series names its table, publication date and unit, with years in order and no gaps filled", () => {
    expect(PRICE_SERIES.length).toBeGreaterThan(20);
    for (const s of PRICE_SERIES) {
      expect(s.table && s.tableTitle && s.url && s.unit && s.published).toBeTruthy();
      expect(s.points.every(([y, v], i) => v > 0 && (i === 0 || y > s.points[i - 1]![0]))).toBe(
        true,
      );
    }
  });

  it("offers only periods the yearly data supports", () => {
    const bill = priceSeries("hh-elec-bill")!,
      biz = priceSeries("biz-elec-average")!;
    for (const r of ["today", "7d", "30d", "12m"] as const)
      expect(rangeAvailable(r, [biz])).toBe(false);
    expect(rangeAvailable("5y", [bill])).toBe(true);
    expect(rangeAvailable("20y", [bill])).toBe(false);
    expect(rangeAvailable("20y", [biz])).toBe(true);
    expect(rangeAvailable("20y", [biz, bill])).toBe(false);
    expect(sliceRange(biz, "5y").map((p) => p[0])).toEqual([2021, 2022, 2023, 2024, 2025]);
    expect(sliceRange(biz, "all")).toBe(biz.points);
  });

  it("finds the published peak and low, and flags a copy once the next release date passes", () => {
    const e = extremes({
      ...priceSeries("biz-gas-average")!,
      points: [
        [2020, 2],
        [2021, 5],
        [2022, 1],
      ],
    })!;
    expect(e.peak).toEqual([2021, 5]);
    expect(e.low).toEqual([2022, 1]);
    expect(editionStatus({ nextUpdate: "2026-12-17" }, "2026-12-16")).toBe("current");
    expect(editionStatus({ nextUpdate: "2026-12-17" }, "2026-12-17")).toBe("newer-due");
    expect(editionStatus({ nextUpdate: null }, "2030-01-01")).toBe("current");
  });
});

describe("energy cost calculator", () => {
  it("adds unit cost and standing charges and scales to a day, month and year", () => {
    const r = energyCost({
      elecKwh: 300,
      gasKwh: 1000,
      elecRate: 25,
      gasRate: 6,
      elecStanding: 50,
      gasStanding: 30,
      days: 30,
    })!;
    expect(r.elec).toBeCloseTo(90);
    expect(r.gas).toBeCloseTo(69);
    expect(r.total).toBeCloseTo(159);
    expect(r.perDay).toBeCloseTo(5.3);
    expect(r.perYear).toBeCloseTo(1934.5);
    expect(r.perMonth).toBeCloseTo(1934.5 / 12);
  });
  it("gives no result for unusable input", () => {
    const base = {
      elecKwh: 1,
      gasKwh: 1,
      elecRate: 1,
      gasRate: 1,
      elecStanding: 1,
      gasStanding: 1,
      days: 30,
    };
    expect(energyCost({ ...base, days: 0 })).toBeNull();
    expect(energyCost({ ...base, elecRate: -1 })).toBeNull();
    expect(energyCost({ ...base, gasKwh: Number.NaN })).toBeNull();
  });
});

describe("Eurostat price tables", () => {
  const geo = { EU27_2020: 0, AA: 1, BB: 2, CC: 3, DD: 4, EE: 5, FF: 6 };
  const answer = (value: Record<string, number>) => ({
    id: ["freq", "geo", "time"],
    size: [1, 7, 2],
    updated: "2026-10-19T23:00:00+0200",
    value,
    status: { "3": "e" },
    dimension: {
      geo: { category: { index: geo, label: { AA: "Aland", BB: "Borduria" } } },
      time: { category: { index: { "2025-S2": 0, "2026-S1": 1 } } },
    },
  });
  it("uses the newest half-year, ranks cheapest first and leaves a missing country empty", () => {
    const t = parseEurope(
      "hh-elec",
      answer({ "1": 0.25, "3": 0.3, "5": 0.1, "7": 0.2, "9": 0.4, "11": 0.5, "4": 0.9 }),
    )!;
    expect(t.period).toBe("2026-S1");
    expect(t.rows.map((r) => r.geo)).toEqual(["BB", "CC", "AA", "DD", "EE", "FF"]);
    expect(t.rows.find((r) => r.geo === "FF")!.value).toBeNull();
    expect(t.rows.find((r) => r.geo === "AA")!.flag).toBe("e");
    expect(t.eu!.value).toBe(0.25);
  });
  it("falls back a half-year when the newest is mostly unpublished, and rejects other shapes", () => {
    const t = parseEurope(
      "hh-elec",
      answer({ "2": 0.3, "4": 0.1, "6": 0.2, "8": 0.4, "10": 0.5, "3": 0.9 }),
    )!;
    expect(t.period).toBe("2025-S2");
    expect(
      parseEurope("hh-elec", {
        id: ["geo", "time", "tax"],
        size: [7, 2, 2],
        dimension: {},
        value: {},
      }),
    ).toBeNull();
    expect(parseEurope("hh-elec", null)).toBeNull();
    expect(periodLabel("2026-S1")).toBe("January to June 2026");
  });
});
