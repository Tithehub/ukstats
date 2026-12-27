// Which presenter lines are about to go on air. Pure: it reuses the very builders the broadcast screen uses,
// so the words voiced ahead of time are the words the screen asks for.
import { buildRundown, countrySegment, goldSegment, type Segment } from "./stream-rundown";
import {
  buildUkHour,
  COUNTRY_SLOT_MS,
  EXPLAINER_START,
  HOUR_MS,
  positionAt,
  PROMO_EVERY_MS,
  PROMO_MS,
  promoAt,
  SPONSOR_BREAK_MS,
  SPONSOR_BREAK_STARTS,
  worldCountryAt,
} from "./stream-schedule";
import {
  lineMs,
  readingList,
  scriptForCard,
  scriptForHeadline,
  scriptForPromo,
  scriptForSponsorBreak,
  speakable,
  SPONSOR_CARD_MS,
} from "./stream-script";
import { explainerChapters, GLOBE_NO_CAM_LINE } from "./stream-explainer";
import { FEATURED_STORY } from "./featured-story.data";
import { COUNTRIES, type CountryPayload } from "./countries";
import type { Metric } from "./uk-stats";
import type { OfficialWarning } from "./unrest";
import type { ReportItem } from "./news-reports";
import type { GoldTable } from "./gold";

/** Said to fill a pause; the same words as in the presenter components (a test keeps them equal). */
export const BRIDGE_LINE = "Full figures, sources and dates are on ukstats.co.uk.";
export const WORLD = COUNTRIES.map((c) => ({ code: c.code, key: c.name.toLowerCase() }));

/** How far ahead settled lines (figures, scripts) are voiced, and how close to air time changing lines (headlines) are. */
export const AHEAD_MS = 3 * HOUR_MS;
export const VOLATILE_AHEAD_MS = 20 * 60_000;

export interface AirLine {
  text: string;
  at: number;
  volatile: boolean;
}
export interface RundownInput {
  metrics: Metric[];
  warnings: OfficialWarning[];
  reports: ReportItem[];
  /** undefined = the table could not be read in time: gold lines are left for later rather than guessed. */
  gold: GoldTable | null | undefined;
  sponsors: { name: string; label: string }[];
  /** Saved country figures by country code; a country that is not loaded is skipped. */
  countries: Record<string, CountryPayload | null | undefined>;
}

/** Sponsor's web address as the screen shows and says it. */
export function sponsorLabel(url: string | null | undefined): string {
  try {
    const u = new URL(url ?? "");
    if (u.protocol !== "https:" && u.protocol !== "http:") throw 0;
    return u.hostname;
  } catch {
    return "ukstats.co.uk/sponsors";
  }
}

const hourStarts = (now: Date, ahead: number): number[] => {
  const first = now.getTime() - positionAt(now).msIntoHour;
  const out: number[] = [];
  for (let t = first; t <= now.getTime() + ahead; t += HOUR_MS) out.push(t);
  return out;
};

/** Country codes on air in the world hours inside the window, so only those saved figures need loading. */
export function upcomingCountryCodes(now: Date, ahead = AHEAD_MS): string[] {
  const keys = WORLD.map((w) => w.key),
    out = new Set<string>();
  for (const h of hourStarts(now, ahead)) {
    const pos = positionAt(new Date(h + 1000));
    if (pos.mode !== "world") continue;
    for (let s = 0; s < HOUR_MS / COUNTRY_SLOT_MS; s++) {
      const at = h + s * COUNTRY_SLOT_MS;
      if (at + COUNTRY_SLOT_MS < now.getTime() || at > now.getTime() + ahead) continue;
      out.add(WORLD[worldCountryAt(keys, { ...pos, msIntoHour: s * COUNTRY_SLOT_MS }).index]!.code);
    }
  }
  return [...out];
}

/** Every line due on air between now and now + ahead, earliest first, each once. */
export function upcomingLines(
  input: RundownInput,
  now: Date,
  ahead = AHEAD_MS,
  volatileAhead = VOLATILE_AHEAD_MS,
): AirLine[] {
  const t0 = now.getTime(),
    out: AirLine[] = [];
  const add = (text: string, at: number, volatile = false) => {
    if (text) out.push({ text, at, volatile });
  };
  /** One slot's reading list on its own timetable; lines the slot ends before reaching never air. */
  const slot = (seg: Segment, deep: boolean, start: number, length: number) => {
    const volatile = new Set(seg.headlines.map(scriptForHeadline).map(speakable));
    // The live emergency-flight count changes by the minute: it is voiced only when it is said on air, never ahead.
    const skip =
      seg.id === "flights"
        ? new Set(seg.cards.map((c) => speakable(scriptForCard(c, deep))))
        : null;
    // A slot on air now repeats its list until it ends, so its earlier lines come round again; pointer slots read once and hold.
    const looping = !seg.pointer && start <= t0 && t0 < start + length;
    let t = 0;
    for (const text of readingList(seg, deep)) {
      if (t >= length) break;
      if (!skip?.has(text) && !(seg.id === "gold" && input.gold === undefined))
        add(text, looping ? Math.max(start + t, t0) : start + t, volatile.has(text));
      t += lineMs(text);
    }
  };
  const keys = WORLD.map((w) => w.key);
  const promo = scriptForPromo(input.sponsors.map((s) => s.name));
  for (const h of hourStarts(now, ahead)) {
    const pos = positionAt(new Date(h + 1000));
    const when = new Date(Math.max(t0, h));
    if (pos.mode === "uk") {
      const rundown = buildRundown({
        metrics: input.metrics,
        warnings: input.warnings,
        reports: input.reports,
        emergencyPlanes: 0,
        now: when,
        featured: FEATURED_STORY,
        siteSections: true,
      }).map((x) => (x.id === "gold" ? goldSegment(input.gold ?? null) : x));
      for (const s of buildUkHour(rundown, pos.hourIndex))
        slot(s.seg, pos.ukPart === 2, h + s.start, s.end - s.start);
    } else {
      for (let i = 0; i < HOUR_MS / COUNTRY_SLOT_MS; i++) {
        const w = WORLD[worldCountryAt(keys, { ...pos, msIntoHour: i * COUNTRY_SLOT_MS }).index]!;
        const payload = input.countries[w.code];
        if (payload)
          slot(
            countrySegment(w.key, payload, input.warnings, when, input.reports),
            false,
            h + i * COUNTRY_SLOT_MS,
            COUNTRY_SLOT_MS,
          );
      }
    }
    // Breaks air in every hour: the quarter-hour "About UKStats" promo, the sponsor breaks and the :30 explainer.
    for (let q = 0; q * PROMO_EVERY_MS < HOUR_MS; q++) {
      if (promoAt(q * PROMO_EVERY_MS).active)
        promo.forEach((l, i) => add(l, h + q * PROMO_EVERY_MS + i * (PROMO_MS / promo.length)));
    }
    for (const b of SPONSOR_BREAK_STARTS)
      for (let ms = 0; ms < SPONSOR_BREAK_MS; ms += SPONSOR_CARD_MS)
        add(scriptForSponsorBreak(input.sponsors, ms)?.line ?? "", h + b + ms);
    let ex = h + EXPLAINER_START;
    for (const c of explainerChapters()) {
      c.lines.forEach((l, i) => {
        add(l, ex);
        ex += c.lineMs[i]!;
      });
      if (c.id === "globe") add(GLOBE_NO_CAM_LINE, ex - c.lineMs.at(-1)!);
    }
  }
  add(BRIDGE_LINE, t0);
  const seen = new Set<string>();
  return out
    .map((l) => ({ ...l, text: speakable(l.text) }))
    .filter(
      (l) =>
        l.text && l.at + lineMs(l.text) >= t0 && l.at <= t0 + (l.volatile ? volatileAhead : ahead),
    )
    .sort((a, b) => a.at - b.at)
    .filter((l) => (seen.has(l.text) ? false : (seen.add(l.text), true)));
}
