import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PNC_SEXUAL_BY_NATIONALITY, PNC_SEXUAL_TOTALS, PNC_YEARS } from "./pnc-nationality.data";
import {
  OTHER_RECORDED,
  PNC_COVERAGE,
  UK,
  UNKNOWN,
  cellFor,
  cellText,
  change,
  detailCell,
  detailCsv,
  groupCsv,
  otherRecorded,
  pncHeadlines,
  pncRegisterMetrics,
  withPncFigures,
  rowsFor,
  shareOf,
  totalFor,
  type PncDetail,
} from "./pnc-nationality";

const detail = JSON.parse(
  readFileSync("public/data/pnc-sexual-offence-types-by-nationality.json", "utf8"),
) as PncDetail;

describe("PNC sexual offence conviction occasions by recorded nationality", () => {
  it("matches the totals in the Ministry of Justice tables 1A to 6A", () => {
    expect([...PNC_YEARS]).toEqual([2020, 2021, 2022, 2023, 2024, 2025]);
    expect([...PNC_SEXUAL_TOTALS]).toEqual([3882, 5636, 5885, 6819, 7874, 8569]);
    expect(cellFor(UK, 2025)).toBe(6649);
    expect(cellFor(UNKNOWN, 2025)).toBe(569);
    expect(cellFor("Romania", 2020)).toBe(72);
  });
  it("never lists more than the published total in any year (aggregation check)", () => {
    PNC_YEARS.forEach((y, i) => {
      const listed = Object.values(PNC_SEXUAL_BY_NATIONALITY).reduce(
        (s, row) => s + (typeof row[i] === "number" ? (row[i] as number) : 0),
        0,
      );
      expect(listed).toBeLessThanOrEqual(totalFor(y)!);
    });
  });
  it("has no duplicate nationality once case and spacing are ignored", () => {
    const keys = Object.keys(PNC_SEXUAL_BY_NATIONALITY).map((k) => k.trim().toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("keeps suppressed values suppressed: no share, no change, no number", () => {
    expect(cellFor("Other", 2020)).toBe("c");
    expect(cellText("c")).toBe("Suppressed");
    expect(shareOf("c", 2020)).toBeNull();
    expect(change("c", 12)).toBeNull();
    expect(change(15, "c")).toBeNull();
    expect(groupCsv()).toContain("[c] suppressed");
    const row = rowsFor(2021).find((r) => r.name === "Other");
    expect(row?.change).toBeNull();
  });
  it("treats a nationality missing from a year's table as not listed, never zero", () => {
    expect(cellFor("Armenia", 2020)).toBeNull();
    expect(cellText(null)).toBe("Not listed");
    expect(rowsFor(2020).some((r) => r.name === "Armenia")).toBe(false);
  });
  it("never counts unknown nationality as foreign", () => {
    expect(otherRecorded(2025)).toBe(8569 - 6649 - 569);
    expect(cellFor(OTHER_RECORDED, 2025)).toBe(1351);
    expect(
      otherRecorded(2025)! + (cellFor(UNKNOWN, 2025) as number) + (cellFor(UK, 2025) as number),
    ).toBe(8569);
  });
  it("calculates shares and year-on-year change only from published numbers", () => {
    expect(shareOf(6649, 2025)!.toFixed(1)).toBe("77.6");
    expect(change(8569, 7874)).toEqual({ diff: 695, pct: (695 / 7874) * 100 });
    expect(shareOf(null, 2025)).toBeNull();
  });
  it("labels every register card England and Wales, never UK-wide, and carries the qualifications", () => {
    const cards = pncRegisterMetrics();
    expect(cards.map((c) => c.value)).toEqual(["8,569", "6,649", "1,351", "569"]);
    for (const c of cards) {
      expect(c.sub).toContain(PNC_COVERAGE);
      expect(c.sub).toContain("not people");
      expect(c.note).toContain("must not be used for population-based rates");
      expect(`${c.title} ${c.sub}`).not.toMatch(
        /UK-wide|United Kingdom total|per 100,000|per capita/i,
      );
      expect(c.period).toBe("2025");
      expect(c.asOf).toBe("2026-12-18");
    }
    expect(cards[2]?.derivedFrom).toBeTruthy();
  });
  it("adds the cards once and leaves the saved payload untouched", () => {
    const saved = { metrics: [], fetchedAt: "x" };
    const out = withPncFigures(saved);
    expect(out.metrics).toHaveLength(4);
    expect(saved.metrics).toHaveLength(0);
    expect(withPncFigures(out).metrics).toHaveLength(4);
  });
  it("writes headlines that carry coverage and the occasions-not-people qualification", () => {
    const lines = pncHeadlines();
    expect(lines[0]).toContain("8,569");
    expect(lines[0]).toContain("England and Wales");
    expect(lines.join(" ")).not.toMatch(/more likely|rate|per /i);
  });
  it("offence-type tables: published counts, suppressed, blank-in-source and not-listed stay distinct", () => {
    const rape = detail.offences.indexOf("19C Rape of a female aged 16 or over");
    expect(rape).toBeGreaterThanOrEqual(0);
    expect(typeof detailCell(detail, 2025, UK, rape)).toBe("number");
    const trafficking = detail.offences.indexOf("72 Human trafficking for sexual exploitation");
    expect(detailCell(detail, 2020, UK, trafficking)).toBeUndefined();
    const blank = detail.offences.indexOf(
      "22A.1 Causing sexual activity without consent - penetration",
    );
    expect(detailCell(detail, 2023, "São Tomé and Príncipe", blank)).toBeNull();
    expect(detailCsv(detail, UK)).toContain("19C Rape of a female aged 16 or over");
    for (const [year, y] of Object.entries(detail.years))
      for (const [name, row] of Object.entries(y.rows)) {
        const known = row.reduce<number>((s, v) => s + (typeof v === "number" ? v : 0), 0);
        const group = cellFor(name, Number(year));
        if (typeof group === "number") expect(known).toBeLessThanOrEqual(group);
      }
  });
});
