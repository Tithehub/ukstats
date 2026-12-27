// Sponsor card measurement. Pure rules here; the browser side is SponsorMeter.tsx and the saved daily totals are written by sponsor-meter.functions.ts.
// An impression is a sponsor card fully inside the window of a visible tab for at least IMPRESSION_MS, counted once per appearance of that card.

export const IMPRESSION_MS = 2_000;
/** Where a card can be counted. Clean OBS/TV outputs are not in the list: they cannot tell whether anyone is watching, so they count nothing. */
export const PLACEMENTS = [
  "home-broadcast",
  "section-broadcast",
  "energy-broadcast",
  "banner",
  "strip",
  "sponsors-page",
] as const;
export type Placement = (typeof PLACEMENTS)[number];
export const isPlacement = (v: unknown): v is Placement =>
  typeof v === "string" && (PLACEMENTS as readonly string[]).includes(v);

export interface CardSighting {
  id: string;
  onScreen: boolean;
  tabVisible: boolean;
}
export interface WatchState {
  id: string | null;
  sinceMs: number;
  counted: boolean;
}
export const startWatch = (): WatchState => ({ id: null, sinceMs: 0, counted: false });

/** One look at the page. Returns the next state and the card to count now, if this look completes an impression.
 *  A hidden tab, a card scrolled or scaled out of the window, or a change of card all restart the two seconds; a card already counted is not counted again until another card has taken its place. */
export function watchStep(
  s: WatchState,
  now: number,
  seen: CardSighting | null,
): { state: WatchState; count: string | null } {
  if (!seen || !seen.onScreen || !seen.tabVisible)
    return {
      state: { id: s.id, sinceMs: now, counted: s.counted && seen?.id === s.id },
      count: null,
    };
  if (seen.id !== s.id)
    return { state: { id: seen.id, sinceMs: now, counted: false }, count: null };
  if (!s.counted && now - s.sinceMs >= IMPRESSION_MS)
    return { state: { ...s, counted: true }, count: s.id };
  return { state: s, count: null };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
/** Only real sponsor lines are saved; UKStats' own promotion cards (ids like "promo-rent") are measured as events only. */
export const isSponsorId = (id: string): boolean => UUID.test(id);

export interface CountRow {
  sponsor_id: string;
  placement: Placement;
  shown: number;
  clicks: number;
}
/** The most one browser can honestly report in one send (sent about once a minute; a card stays up at least 10 seconds). Anything larger is cut to this. */
export const MAX_SHOWN_PER_SEND = 8;
export const MAX_CLICKS_PER_SEND = 3;
export const MAX_ROWS_PER_SEND = 24;

/** Server-side check of what a browser sent: unknown shapes are dropped, counts are capped, empty rows removed. */
export function cleanCounts(input: unknown): CountRow[] {
  if (!Array.isArray(input)) return [];
  const out = new Map<string, CountRow>();
  for (const r of input.slice(0, MAX_ROWS_PER_SEND)) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const id = o["sponsor_id"],
      placement = o["placement"];
    if (typeof id !== "string" || !isSponsorId(id) || !isPlacement(placement)) continue;
    const cap = (v: unknown, max: number) =>
      typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
    const key = `${id}|${placement}`,
      prev = out.get(key);
    const shown = Math.min(
      MAX_SHOWN_PER_SEND,
      (prev?.shown ?? 0) + cap(o["shown"], MAX_SHOWN_PER_SEND),
    );
    const clicks = Math.min(
      MAX_CLICKS_PER_SEND,
      (prev?.clicks ?? 0) + cap(o["clicks"], MAX_CLICKS_PER_SEND),
    );
    out.set(key, { sponsor_id: id.toLowerCase(), placement, shown, clicks });
  }
  return [...out.values()].filter((r) => r.shown > 0 || r.clicks > 0);
}

/** Browsers that say they are automated. Their counts are not saved. Nothing here looks at country or device. */
export const declaresAutomation = (userAgent: string | null | undefined): boolean =>
  !userAgent ||
  /bot\b|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|scrap|curl\/|wget\/|python-|node-fetch|axios|phantom|puppeteer|playwright/i.test(
    userAgent,
  );

export interface DayRow {
  day: string;
  placement: string;
  shown: number;
  clicks: number;
}
/** Totals for a sponsor's results page. The click rate is given only when there are displays to divide by. */
export function summarise(rows: readonly DayRow[]) {
  const shown = rows.reduce((t, r) => t + r.shown, 0),
    clicks = rows.reduce((t, r) => t + r.clicks, 0);
  const days = [...new Set(rows.map((r) => r.day))].sort();
  const by = new Map<string, { shown: number; clicks: number }>();
  for (const r of rows) {
    const p = by.get(r.placement) ?? { shown: 0, clicks: 0 };
    p.shown += r.shown;
    p.clicks += r.clicks;
    by.set(r.placement, p);
  }
  return {
    shown,
    clicks,
    rate: shown > 0 ? clicks / shown : null,
    first: days[0] ?? null,
    last: days[days.length - 1] ?? null,
    daysWithResults: days.length,
    placements: [...by.entries()]
      .map(([placement, v]) => ({ placement, ...v }))
      .sort((a, b) => b.shown - a.shown),
  };
}
export const PLACEMENT_NAMES: Record<string, string> = {
  "home-broadcast": "Home page live broadcast",
  "section-broadcast": "LIVE section broadcasts",
  "energy-broadcast": "Energy LIVE broadcast",
  banner: "Sponsor banner on pages",
  strip: "“Supported by” line",
  "sponsors-page": "Sponsors page",
};
