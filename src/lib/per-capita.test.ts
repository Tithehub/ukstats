import { describe, expect, it } from "vitest";
import {
  DEFINITIONS,
  FOI_PARTS,
  INGREDIENTS,
  METHOD_IF_PUBLISHED,
  PER_CAPITA_SOURCES,
  PER_CAPITA_STATUS,
  THREE_MEASURES,
  foiDraft,
  foiDraftAll,
} from "./per-capita";
import { CURATED_GAPS, askRoutes } from "./not-published";
import { PNC_SEXUAL_BY_NATIONALITY } from "./pnc-nationality.data";

const everything = JSON.stringify({
  THREE_MEASURES,
  INGREDIENTS,
  DEFINITIONS,
  METHOD_IF_PUBLISHED,
  draft: foiDraftAll(),
});

describe("per capita comparison", () => {
  it("states that no rate can be calculated and publishes none", () => {
    expect(PER_CAPITA_STATUS).toBe("Cannot be calculated from published data");
    // No "12.3 per 100,000", no "3 times", no percentage and no population count anywhere.
    expect(everything).not.toMatch(/\d[\d,.]*\s*(per|in every)\s+100,000/i);
    expect(everything).not.toMatch(/\d[\d.]*\s*(times|x)\s+(more|as|higher|less|lower)/i);
    expect(everything).not.toMatch(/\d\s*%/);
    expect(everything).not.toMatch(/\d[\d.]*\s*(million|thousand)/i);
  });
  it("names no individual nationality, so nothing can be read as a ranking", () => {
    const named = Object.keys(PNC_SEXUAL_BY_NATIONALITY).filter(
      (n) => n.length > 4 && n !== "Unknown" && n !== "United Kingdom" && everything.includes(n),
    );
    expect(named).toEqual([]);
  });
  it("covers every ingredient the owner asked for, each with a dated official source", () => {
    expect(INGREDIENTS.map((r) => r.need)).toEqual([
      "Conviction numerator",
      "Population denominator",
      "Reference year",
      "Geographical coverage",
      "Age and sex",
      "Matching definition",
    ]);
    for (const src of [...INGREDIENTS.map((r) => r.source), ...Object.values(PER_CAPITA_SOURCES)]) {
      expect(src.url).toMatch(/^https:\/\/www\.(gov\.uk|ons\.gov\.uk)\//);
      expect(src.published).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it("keeps nationality apart from country of birth, citizenship and immigration status", () => {
    expect(DEFINITIONS.map((d) => d.term)).toEqual([
      "Nationality",
      "Country of birth",
      "Citizenship",
      "Immigration status",
    ]);
    expect(DEFINITIONS.filter((d) => d.inConvictionData).map((d) => d.term)).toEqual([
      "Nationality",
    ]);
  });
  it("drafts a request to each body that asks for people, population, age and sex", () => {
    expect(FOI_PARTS.map((p) => p.to)).toEqual([
      "Ministry of Justice",
      "Office for National Statistics",
      "Home Office",
    ]);
    for (const part of FOI_PARTS) {
      const text = foiDraft(part);
      expect(text).toContain("Freedom of Information Act 2000");
      expect(text).toContain("small numbers may be suppressed");
      // The body has its own checked contact route as well as the general guide.
      expect(askRoutes(part.holder).routes.length).toBeGreaterThan(1);
    }
    expect(foiDraft(FOI_PARTS[0]!)).toMatch(/distinct individuals/);
    expect(foiDraft(FOI_PARTS[0]!)).toMatch(/sex and by age band/);
    expect(foiDraft(FOI_PARTS[1]!)).toMatch(/individual nationality, sex and age band/);
    expect(foiDraft(FOI_PARTS[2]!)).toMatch(/immigration status/);
  });
  it("lists the missing population denominator on the Not Published page", () => {
    const gap = CURATED_GAPS.find((g) => g.id === "pnc-population");
    expect(gap?.holder).toBe("Office for National Statistics");
    expect(gap?.evidence.url).toBe(PER_CAPITA_SOURCES.onsFoi.url);
    expect(CURATED_GAPS.find((g) => g.id === "pnc-rates")?.page?.hash).toBe("per-capita");
  });
});
