import { describe, expect, it } from "vitest";
import {
  CENSUS_PASSPORTS,
  MID_2022,
  NON_UK_BORN_2022,
  SURVEY_BY_YEAR,
} from "./per-capita-population.data";
import { allYearRates, passportRates, ratePer100k, rateText, yearRates } from "./per-capita-rates";
import { OTHER_RECORDED, UK, UNKNOWN, cellFor } from "./pnc-nationality";

describe("per capita rates", () => {
  it("is count ÷ population × 100,000 and nothing else", () => {
    expect(ratePer100k(50, 1_000_000)).toBe(5);
    expect(rateText(ratePer100k(3068, 53_448_000))).toBe("5.7");
  });
  it("gives no rate from a suppressed, unlisted or missing figure", () => {
    expect(ratePer100k("c", 1_000_000)).toBeNull();
    expect(ratePer100k(null, 1_000_000)).toBeNull();
    expect(ratePer100k(12, null)).toBeNull();
    expect(ratePer100k(12, 0)).toBeNull();
    expect(rateText(null)).toBe("No rate");
  });
  it("uses the survey's England and Wales nationals for 2020 and 2021", () => {
    for (const year of [2020, 2021] as const) {
      const y = yearRates(year);
      const s = SURVEY_BY_YEAR[year];
      expect(y.basis).toBe("nationality");
      expect(y.groups.map((g) => g.name)).toEqual([UK, OTHER_RECORDED]);
      const [uk, other] = y.groups;
      expect(uk?.denominator.population).toBe(
        s.british.england.estimate + s.british.wales.estimate,
      );
      expect(other?.denominator.population).toBe(
        s.nonBritish.england.estimate + s.nonBritish.wales.estimate,
      );
      for (const g of y.groups) {
        const count = cellFor(g.name, year) as number;
        expect(g.rate).toBeCloseTo((count / g.denominator.population) * 100_000, 10);
        // The range brackets the rate and comes from the publisher's own intervals.
        expect(g.range![0]).toBeLessThan(g.rate!);
        expect(g.range![1]).toBeGreaterThan(g.rate!);
      }
    }
  });
  it("labels 2022 as country of birth, with no invented margin of error", () => {
    const y = yearRates(2022);
    const nonUk = NON_UK_BORN_2022.euBorn + NON_UK_BORN_2022.nonEuBorn;
    expect(y.basis).toBe("birth");
    expect(y.groups[0]?.denominator.population).toBe(MID_2022.population - nonUk);
    expect(y.groups[1]?.denominator.population).toBe(nonUk);
    expect(y.groups.every((g) => g.range === null)).toBe(true);
    expect(y.cautions.join(" ")).toMatch(/country of birth.*different groups/);
    expect(y.cautions.join(" ")).toMatch(/experimental and provisional/);
  });
  it("shows no rate for 2023, 2024 or 2025 and says which figure is missing", () => {
    for (const year of [2023, 2024, 2025]) {
      const y = yearRates(year);
      expect(y.basis).toBeNull();
      expect(y.groups).toEqual([]);
      expect(y.missing).toMatch(/No official population/);
    }
    expect(allYearRates().map((y) => y.year)).toEqual([2020, 2021, 2022, 2023, 2024, 2025]);
  });
  it("never puts Unknown nationality in either group", () => {
    for (const y of allYearRates()) {
      expect(y.groups.some((g) => g.name === UNKNOWN)).toBe(false);
      expect(y.unknown).toBe(cellFor(UNKNOWN, y.year));
    }
  });
  it("lists individual nationalities in the census's order, with no rate for suppressed counts", () => {
    const rows = passportRates();
    expect(rows.map((r) => r.name)).toEqual(Object.keys(CENSUS_PASSPORTS.byCountry));
    expect(rows.some((r) => r.name === UK)).toBe(false);
    for (const r of rows) {
      if (typeof r.count === "number") {
        expect(r.rate).toBeCloseTo((r.count / r.passportHolders) * 100_000, 10);
      } else {
        expect(r.rate).toBeNull();
      }
    }
    expect(rows.find((r) => r.name === "Germany")?.rate).toBeNull();
  });
});
