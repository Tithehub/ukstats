import { describe, expect, it } from "vitest";
import { EXPLAINER_MS, explainerChapters, explainerStep } from "./stream-explainer";
import { explainerAt, promoAt, sponsorBreakAt } from "./stream-schedule";

describe("hourly explainer", () => {
  it("airs from :30 for its full length every hour", () => {
    expect(explainerAt(30 * 60_000).active).toBe(true);
    expect(explainerAt(30 * 60_000 + EXPLAINER_MS - 1).active).toBe(true);
    expect(explainerAt(30 * 60_000 + EXPLAINER_MS).active).toBe(false);
    expect(explainerAt(29 * 60_000).active).toBe(false);
  });
  it("runs about four minutes including the site walkthrough, and the schedule uses the same length", () => {
    expect(EXPLAINER_MS).toBeGreaterThanOrEqual(220_000);
    expect(EXPLAINER_MS).toBeLessThanOrEqual(270_000);
    expect(explainerAt(30 * 60_000 + EXPLAINER_MS - 1).active).toBe(true);
    expect(explainerAt(30 * 60_000 + EXPLAINER_MS).active).toBe(false);
  });
  it("gives every spoken line its own time on air", () => {
    for (const c of explainerChapters()) expect(c.lineMs.length).toBe(c.lines.length);
    const w = explainerChapters().find((c) => c.id === "walkthrough")!;
    expect(w.ms).toBe(54_650);
  });
  it("replaces the :30 promo but keeps the sponsor breaks", () => {
    expect(promoAt(30 * 60_000 + 10_000).active).toBe(false);
    expect(promoAt(15 * 60_000 + 10_000).active).toBe(true);
    expect(sponsorBreakAt(15 * 60_000 + 40_000).active).toBe(true);
    expect(sponsorBreakAt(45 * 60_000 + 40_000).active).toBe(true);
  });
  it("says the real report prices", () => {
    const r = explainerChapters()
      .find((c) => c.id === "reports")!
      .lines.join(" ");
    for (const p of ["75p", "£2.49", "£9.99", "£99"]) expect(r).toContain(p);
  });
  it("covers every chapter in order", () => {
    expect(explainerChapters().map((c) => c.id)).toEqual([
      "welcome",
      "globe",
      "sources",
      "reports",
      "rent",
      "sports",
      "walkthrough",
      "close",
    ]);
    const w = explainerChapters()[0]!.ms,
      g0 = explainerChapters()[1]!.lineMs[0]!;
    expect(explainerStep(w).chapter.id).toBe("globe");
    expect(explainerStep(w + g0).line).toBe(1);
  });
});
