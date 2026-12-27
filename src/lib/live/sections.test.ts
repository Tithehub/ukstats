import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { LIVE_SECTIONS, liveSection, sectionHasFigures, sectionMetrics } from "./sections";
import type { Metric } from "@/lib/uk-stats";

const m = (id: string, category: string, value: string | null = "1", status = "ok"): Metric =>
  ({ id, category, value, status, title: id }) as unknown as Metric;

describe("LIVE sections", () => {
  it("each section has a page name, an honest description of its numbers and figures to show", () => {
    for (const s of LIVE_SECTIONS) {
      expect(s.id).toMatch(/^[a-z]+$/);
      expect(s.kind.length).toBeGreaterThan(20);
      expect(s.ids.length + (s.categories?.length ?? 0)).toBeGreaterThan(0);
    }
    expect(new Set(LIVE_SECTIONS.map((s) => s.id)).size).toBe(LIVE_SECTIONS.length);
    expect(liveSection("energy")).toBeUndefined();
  });
  it("links only to pages that exist", () => {
    const files = new Set(readdirSync("src/routes").map((f) => f.replace(/\.tsx?$/, "")));
    const has = (to: string) => {
      const k = to.slice(1).replace(/\//g, ".");
      return files.has(k) || files.has(`${k}.index`) || files.has(k.replace(/\.([^.]+)$/, "_.$1"));
    };
    for (const s of LIVE_SECTIONS)
      for (const l of s.links) expect(has(l.to), `${s.id}: ${l.to}`).toBe(true);
  });
  it("shows named figures first, then the section's categories, each once, and skips figures the register does not carry", () => {
    const pop = liveSection("population")!;
    const got = sectionMetrics(pop, [
      m("uk-born-population", "Population & migration"),
      m("uk-net-migration", "Population & migration"),
      m("uk-population", "Population & migration"),
      m("uk-gdp", "Finance"),
    ]);
    expect(got.map((x) => x.id)).toEqual([
      "uk-population",
      "uk-net-migration",
      "uk-born-population",
    ]);
  });
  it("a section with no published figure is not offered as a dashboard", () => {
    const health = liveSection("healthcare")!;
    expect(sectionHasFigures(health, [m("nhs-ae-4hr", "NHS & doctors", null, "no-feed")])).toBe(
      false,
    );
    expect(
      sectionHasFigures(health, [
        m("nhs-ae-4hr", "NHS & doctors", null, "no-feed"),
        m("nhs-scot-ae-4hr", "NHS & doctors", "62.1%"),
      ]),
    ).toBe(true);
  });
});
