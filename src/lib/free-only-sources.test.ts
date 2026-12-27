import { describe, expect, it } from "vitest";
import { isFreeOnly, PAID_GOLD, PAID_HEADLINES, paidSafe } from "./free-only-sources";
import { LICENCE_REGISTRY } from "./licence-registry.data";

describe("only cleared sources reach paid products", () => {
  const temp = { id: "uk-temp-today", sourceUrl: "https://open-meteo.com/" };
  const archive = { id: "de-temp-30d", sourceUrl: "https://archive-api.open-meteo.com/v1/archive" };
  const cpi = {
    id: "uk-cpi",
    sourceUrl: "https://www.ons.gov.uk/economy/inflationandpriceindices",
  };
  const boats = {
    id: "uk-small-boats-daily",
    sourceUrl:
      "https://www.gov.uk/government/publications/migrants-detected-crossing-the-english-channel-in-small-boats",
  };
  const polls = { id: "uk-voting-intention", sourceUrl: "https://www.ukstats.co.uk/polling" };
  const gmc = {
    id: "gmc-img-share",
    sourceUrl: "https://www.gmc-uk.org/about/what-we-do-and-why/data-and-research",
  };

  it("keeps the weather model, polls and uncleared publishers out; keeps open government figures in", () => {
    expect(paidSafe([temp, archive, cpi, boats, polls, gmc]).map((m) => m.id)).toEqual([
      "uk-cpi",
      "uk-small-boats-daily",
    ]);
  });
  it("holds look-alike, unknown, missing and invalid addresses out of paid products", () => {
    expect(isFreeOnly({ sourceUrl: "https://not-open-meteo.com.example.org/" })).toBe(true);
    expect(isFreeOnly({ sourceUrl: "https://ons.gov.uk.example.org/" })).toBe(true);
    expect(isFreeOnly({ sourceUrl: "https://unknown.example.org/" })).toBe(true);
    expect(isFreeOnly({ sourceUrl: "ftp://www.ons.gov.uk/" })).toBe(true);
    expect(isFreeOnly({ sourceUrl: "https://www.ons.gov.uk/" })).toBe(false);
    expect(isFreeOnly({ sourceUrl: null })).toBe(true);
    expect(isFreeOnly({ sourceUrl: "not a link" })).toBe(true);
  });
  it("holds internally attributed figures until their upstream provenance is cleared", () => {
    expect(
      paidSafe([
        { id: "derived-example", sourceUrl: "https://www.ukstats.co.uk/" },
        { id: "official-example", sourceUrl: "https://www.ons.gov.uk/" },
        { id: "uk-voting-intention", sourceUrl: "https://www.ons.gov.uk/" },
        { id: "missing-example" },
      ]).map((metric) => metric.id),
    ).toEqual(["official-example"]);
  });
  it("headlines and the gold table are not re-supplied in paid products", () => {
    expect(PAID_HEADLINES).toBe(false);
    expect(PAID_GOLD).toBe(false);
  });
  it("a source is cleared for paid products only when its own terms were found to allow it", () => {
    for (const x of LICENCE_REGISTRY) {
      expect(x.paid, x.id).toBe(x.verdict === "ok");
      expect(x.termsUrl.startsWith("https://"), x.id).toBe(true);
    }
    expect(new Set(LICENCE_REGISTRY.map((x) => x.id)).size).toBe(LICENCE_REGISTRY.length);
  });
});
