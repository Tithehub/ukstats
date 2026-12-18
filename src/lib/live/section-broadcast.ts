import type { Metric } from "@/lib/uk-stats";

export const SECTION_SLOT_MS = 12_000;
/** All screens use a London-independent epoch slot, so OBS reloads retain the rundown. */
export function sectionSlot(now: number, count: number): number {
  return count > 0 ? Math.floor(Math.max(0, now) / SECTION_SLOT_MS) % count : 0;
}
/** Never display an unavailable value, even if a stale field remains in the payload. */
export function broadcastValue(metric: Metric): string {
  return metric.status === "ok" && metric.value !== null
    ? metric.value
    : (metric.emptyLabel ?? (metric.status === "no-feed" ? "No live feed" : "Not published"));
}

/** Ticker lines: each figure exactly as shown on its card, with its publisher and period; unavailable figures say so. */
export function sectionTicker(cards: readonly Metric[]): string[] {
  return cards.map(
    (m) =>
      `${m.title}: ${broadcastValue(m)}${m.status === "ok" && m.period ? ` (${m.period})` : ""} · ${m.source}`,
  );
}

/** What one visitor is looking at. "live" follows the shared clock; "held" is that visitor's own choice and never reads the clock. */
export type SectionView = { mode: "live" } | { mode: "held"; index: number };
export function viewIndex(view: SectionView, now: number, count: number): number {
  if (count <= 0) return 0;
  return view.mode === "live" ? sectionSlot(now, count) : ((view.index % count) + count) % count;
}
/** Previous/Next from whatever is on screen now; always ends held. */
export function stepHeld(view: SectionView, now: number, count: number, by: number): SectionView {
  return {
    mode: "held",
    index: count > 0 ? (((viewIndex(view, now, count) + by) % count) + count) % count : 0,
  };
}
