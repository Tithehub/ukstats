import { describe, expect, it } from "vitest";
import { versionKey, versionRows } from "./metric-versions";
import type { Metric } from "./uk-stats";

const m = (over: Partial<Metric>): Metric => ({
  id: "uk-cpi",
  category: "Cost of living",
  title: "CPI inflation, annual rate",
  source: "Office for National Statistics",
  sourceUrl: "https://www.ons.gov.uk/x",
  value: "3.6%",
  sub: null,
  period: "2026 OCT",
  asOf: "2026-11-18T07:00:00.000Z",
  nextDue: null,
  cadence: "Monthly",
  change: null,
  spark: [],
  status: "ok",
  note: null,
  ...over,
});

describe("figure version history", () => {
  const at = "2026-12-13T22:00:00.000Z";
  it("keeps the publisher's date and our sighting time apart", () => {
    const [row] = versionRows([m({})], at);
    expect(row!.publisher_published_at).toBe("2026-11-18T07:00:00.000Z");
    expect(row!.observed_at).toBe(at);
  });
  it("a revision for the same period is a new version; an unchanged figure is not", () => {
    const a = versionKey("uk", m({})),
      same = versionKey("uk", m({})),
      revised = versionKey("uk", m({ value: "3.7%" }));
    expect(same).toBe(a);
    expect(revised).not.toBe(a);
    expect(versionKey("uk", m({ asOf: "2026-12-17T07:00:00.000Z" }))).not.toBe(a);
  });
  it("never records a missing, held or calculated figure", () => {
    const rows = versionRows(
      [
        m({ status: "unavailable", value: null }),
        m({ id: "b", heldSince: at }),
        m({ id: "c", derivedFrom: "uk-asylum-cost" }),
        m({ id: "d", status: "no-feed", value: null }),
      ],
      at,
    );
    expect(rows).toEqual([]);
  });
  it("does not invent a publication date the publisher did not give", () => {
    expect(versionRows([m({ asOf: null })], at)[0]!.publisher_published_at).toBeNull();
    expect(versionRows([m({ asOf: "Autumn 2026" })], at)[0]!.publisher_published_at).toBeNull();
  });
});
