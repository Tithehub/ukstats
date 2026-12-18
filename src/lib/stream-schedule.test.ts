import { describe, expect, it } from "vitest";
import {
  buildUkHour,
  HOUR_MS,
  positionAt,
  sponsorBreakAt,
  ukSlotAt,
  worldCountryAt,
} from "./stream-schedule";
import { countrySegment, type Segment } from "./stream-rundown";

const seg = (id: string): Segment => ({
  id,
  title: id,
  country: "united kingdom",
  topic: id,
  layers: { fl: false, mg: false, nw: false },
  cards: [
    {
      kicker: "",
      title: id,
      value: "1",
      sub: null,
      source: "ONS",
      period: null,
      asOf: null,
      nextDue: null,
      metric: null,
    },
  ],
  headlines: [],
});
const all = [
  "boats",
  "economy",
  "cost",
  "crime",
  "nhs",
  "legal",
  "security",
  "flights",
  "news",
].map(seg);

describe("stream schedule", () => {
  it("fills exactly one hour, opens on headlines then small boats as a major issue", () => {
    const h = buildUkHour(all);
    expect(h[0]!.start).toBe(0);
    expect(h.at(-1)!.end).toBe(HOUR_MS);
    expect(h[0]!.seg.id).toBe("top-story");
    expect(h[1]!.seg.id).toBe("boats-headline");
    expect(h[1]!.seg.headline).toBe(true);
  });
  it("runs headlines again at half past when every topic is published", () => {
    const full = [
      ...all,
      ...[
        "weather",
        "population",
        "housing",
        "politics",
        "warnings",
        "foreign-aid",
        "asylum-cost",
        "scandals",
        "gold",
        "tax-welfare",
        "council-spending",
        "education",
        "safest",
        "online-speech",
      ].map(seg),
    ];
    const half = buildUkHour(full).find((s) => s.seg.id === "news-half")!;
    expect(half.start).toBe(30 * 60_000);
  });
  it("cuts to a 60-second sponsor break after the :15 and :45 promo only", () => {
    expect(sponsorBreakAt(15 * 60_000 + 40_000).active).toBe(true);
    expect(sponsorBreakAt(45 * 60_000 + 99_000).active).toBe(true);
    expect(sponsorBreakAt(16 * 60_000 + 40_000).active).toBe(false);
    expect(sponsorBreakAt(30 * 60_000 + 50_000).active).toBe(false);
  });
  it("brings small boats back at least three times in the UK hour", () => {
    expect(buildUkHour(all).filter((s) => s.seg.topic === "boats").length).toBeGreaterThanOrEqual(
      3,
    );
  });
  it("drops topics without published figures and still fills the hour", () => {
    const h = buildUkHour(all.filter((s) => s.id !== "crime" && s.id !== "nhs"));
    expect(h.some((s) => s.seg.id === "crime")).toBe(false);
    expect(h.at(-1)!.end).toBe(HOUR_MS);
  });
  it("two UK hours then a world hour by the London clock", () => {
    const modes = [18, 19, 20, 21, 22, 23].map(
      (h) => positionAt(new Date(Date.UTC(2026, 10, 4, h, 10))).mode,
    );
    expect(modes.filter((m) => m === "world")).toHaveLength(2);
    expect(modes.filter((m) => m === "uk")).toHaveLength(4);
    expect(ukSlotAt(buildUkHour(all), 0).index).toBe(0);
  });
  it("gives each country five minutes in a world hour", () => {
    const pos = { mode: "world" as const, hourIndex: 1, msIntoHour: 6 * 60_000 };
    const r = worldCountryAt(
      ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m"],
      pos,
    );
    expect(r.index).toBe(1);
  });
  it("other countries show only figures they actually publish", () => {
    const s = countrySegment(
      "france",
      {
        country: { name: "France" } as never,
        fetchedAt: "",
        metrics: [
          { id: "a", title: "GDP", value: "2%", period: "Q2", asOf: null } as never,
          { id: "b", title: "Debt", value: null, period: null, asOf: null } as never,
        ],
      },
      [],
      new Date(),
    );
    expect(s.cards.map((c) => c.title)).toEqual(["GDP"]);
  });
});

describe("three-hour cycle", () => {
  it("runs UK part 1, UK part 2, then world", () => {
    const base = positionAt(new Date("2026-11-04T00:10:00Z")).hourIndex;
    const seq = [0, 1, 2, 3].map((h) => {
      const p = positionAt(new Date(Date.UTC(2026, 10, 4, h, 10)));
      return { m: p.mode, part: p.ukPart, c: p.hourIndex % 3 };
    });
    for (const s of seq) expect(s.m).toBe(s.c === 2 ? "world" : "uk");
    for (const s of seq) if (s.c !== 2) expect(s.part).toBe(s.c === 0 ? 1 : 2);
    expect(typeof base).toBe("number");
  });
  it("keeps sponsor breaks at :15:40 and :45:40 in every hour", () => {
    expect(sponsorBreakAt(15 * 60_000 + 41_000).active).toBe(true);
    expect(sponsorBreakAt(45 * 60_000 + 41_000).active).toBe(true);
  });
});
