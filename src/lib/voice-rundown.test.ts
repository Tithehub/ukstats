import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildRundown, goldSegment } from "./stream-rundown";
import { buildUkHour, positionAt, ukSlotAt } from "./stream-schedule";
import { lineMs, readingList, scriptForPromo, speakable } from "./stream-script";
import { explainerChapters } from "./stream-explainer";
import { FEATURED_STORY } from "./featured-story.data";
import {
  BRIDGE_LINE,
  upcomingCountryCodes,
  upcomingLines,
  WORLD,
  type RundownInput,
} from "./voice-rundown";
import { VOICE_CONFIG, VOICE_VERSION } from "./voice-clip-key";
import type { Metric } from "./uk-stats";
import type { CountryPayload } from "./countries";

const m = (id: string, title: string, category = "Finance", value = "£1bn"): Metric =>
  ({
    id,
    title,
    value,
    status: "ok",
    category,
    source: "ONS",
    period: "2025",
    asOf: null,
    nextDue: null,
    sub: null,
  }) as unknown as Metric;
const metrics = [
  m("uk-foreign-aid", "Total UK foreign aid spend"),
  m("debt", "Public sector net debt"),
  m("cpi", "CPI inflation", "Cost of living", "3.2%"),
  m("crime", "Police recorded crime", "Crime", "6.6m"),
];
const reports = [
  {
    title: "Council publishes budget",
    publisher: "BBC News",
    published: "2026-12-13T09:00:00Z",
    official: false,
    url: "https://example.org",
  },
] as unknown as RundownInput["reports"];
const input: RundownInput = {
  metrics,
  warnings: [],
  reports,
  gold: null,
  sponsors: [{ name: "Acme Ltd", label: "acme.example" }],
  countries: {},
};
const texts = (now: Date, i: RundownInput = input) => upcomingLines(i, now).map((l) => l.text);

/** What the screen asks the presenter to read at a moment in a UK hour — the same steps BroadcastView takes. */
function onScreen(now: Date): string[] {
  const pos = positionAt(now);
  const rundown = buildRundown({
    metrics,
    warnings: [],
    reports,
    emergencyPlanes: 0,
    now,
    featured: FEATURED_STORY,
    siteSections: true,
  }).map((x) => (x.id === "gold" ? goldSegment(null) : x));
  const hour = buildUkHour(rundown, pos.hourIndex),
    at = ukSlotAt(hour, pos.msIntoHour),
    slot = hour[at.index]!;
  const out: string[] = [];
  let t = 0;
  // The list repeats until the slot ends, so every line that fits in the slot is read (again) from here; a pointer slot reads once and holds.
  for (const l of readingList(slot.seg, pos.ukPart === 2)) {
    if (t >= slot.end - slot.start) break;
    if (!slot.seg.pointer || t + lineMs(l) > at.msIntoSlot) out.push(l);
    t += lineMs(l);
  }
  return out;
}

describe("lines voiced ahead are the lines the screen reads", () => {
  // 12:00 London on 13 Dec 2026 is the first UK hour of a cycle; 13:00 is part 2 (in depth); 14:00 is the world hour.
  it.each([
    "2026-12-13T12:05:00Z",
    "2026-12-13T12:21:30Z",
    "2026-12-13T13:02:00Z",
    "2026-12-13T13:40:10Z",
  ])("at %s every line the current slot reads is in the list", (iso) => {
    const now = new Date(iso),
      list = new Set(texts(now));
    const want = onScreen(now).filter((l) => !/squawking an emergency code/.test(l));
    expect(want.length).toBeGreaterThan(0);
    for (const l of want) expect(list.has(l), l).toBe(true);
  });
  it("part 2 reads in depth, so both versions of a figure are prepared", () => {
    const list = texts(new Date("2026-12-13T12:00:30Z"));
    expect(
      list.some((l) => l.startsWith("Public sector net debt.") && !l.includes("Reference period")),
    ).toBe(true);
    expect(
      list.some((l) => l.startsWith("Public sector net debt.") && l.includes("Reference period")),
    ).toBe(true);
  });
  it("includes the breaks: promo, sponsor line, hourly explainer and the bridge line", () => {
    const list = texts(new Date("2026-12-13T12:00:00Z"));
    for (const l of scriptForPromo(["Acme Ltd"])) expect(list).toContain(speakable(l));
    expect(list.some((l) => l.includes("Acme Ltd") && l.includes("acme.example"))).toBe(true);
    for (const l of explainerChapters().flatMap((c) => c.lines))
      expect(list).toContain(speakable(l));
    expect(list).toContain(BRIDGE_LINE);
  });
  it("each line appears once, earliest first, and nothing empty", () => {
    const lines = upcomingLines(input, new Date("2026-12-13T12:00:00Z"));
    expect(new Set(lines.map((l) => l.text)).size).toBe(lines.length);
    expect(lines.every((l) => l.text.length > 0)).toBe(true);
    expect([...lines].sort((a, b) => a.at - b.at)).toEqual(lines);
  });
  it("a changed figure changes the line; the old wording is no longer asked for", () => {
    const now = new Date("2026-12-13T12:00:00Z");
    const next = texts(now, {
      ...input,
      metrics: metrics.map((x) => (x.id === "debt" ? { ...x, value: "£2bn" } : x)),
    });
    expect(texts(now).some((l) => l.includes("Public sector net debt. £1bn."))).toBe(true);
    expect(next.some((l) => l.includes("Public sector net debt. £2bn."))).toBe(true);
    expect(next.some((l) => l.includes("Public sector net debt. £1bn."))).toBe(false);
  });
  it("headlines are prepared only close to air time; the minute-by-minute flight count never ahead", () => {
    const lines = upcomingLines(input, new Date("2026-12-13T12:00:00Z"));
    const heads = lines.filter((l) => l.volatile);
    expect(heads.length).toBeGreaterThan(0);
    for (const h of heads)
      expect(h.at - Date.parse("2026-12-13T12:00:00Z")).toBeLessThanOrEqual(20 * 60_000);
    expect(lines.some((l) => /squawking an emergency code/.test(l.text))).toBe(false);
  });
  it("gold is left for later when its table could not be read, rather than voicing a failure line", () => {
    const now = new Date("2026-12-13T12:00:00Z");
    expect(texts(now).some((l) => l.startsWith("Gold reserves."))).toBe(true);
    expect(
      texts(now, { ...input, gold: undefined }).some((l) => l.startsWith("Gold reserves")),
    ).toBe(false);
  });
  it("world hours use only saved country figures, for the countries actually on air", () => {
    const now = new Date("2026-12-13T13:30:00Z"),
      codes = upcomingCountryCodes(now);
    expect(codes.length).toBeGreaterThan(0);
    expect(codes.length).toBeLessThanOrEqual(24);
    const code = codes[0]!,
      name = WORLD.find((w) => w.code === code)!.key;
    const payload = {
      country: { name: "Testland" },
      metrics: [
        {
          title: "Unemployment rate",
          value: "5.1%",
          source: "Eurostat",
          period: "Oct 2026",
          asOf: null,
        },
      ],
    } as unknown as CountryPayload;
    const list = texts(now, { ...input, countries: { [code]: payload } });
    expect(name.length).toBeGreaterThan(0);
    expect(list.some((l) => l.startsWith("Unemployment rate. 5.1%."))).toBe(true);
  });
});

describe("voice identity", () => {
  it("the bridge line is word for word what the presenters say", () => {
    for (const f of ["OrbitPresenter.tsx", "Presenter.tsx"])
      expect(readFileSync(`src/components/stream/${f}`, "utf8")).toContain(
        `const BRIDGE = "${BRIDGE_LINE}";`,
      );
  });
  it("clip names stand for one exact voice set-up: change the voice and VOICE_VERSION must change with it", () => {
    expect(
      `${VOICE_VERSION}|${VOICE_CONFIG.model}|${VOICE_CONFIG.voice}|${VOICE_CONFIG.instruction}`,
    ).toBe(
      "kore-v1|google/gemini-3.1-flash-tts-preview|Kore|Read this in a calm, clear British television newsreader voice: ",
    );
  });
});
