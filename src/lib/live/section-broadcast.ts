import type { Metric } from '@/lib/uk-stats';

export const SECTION_SLOT_MS = 12_000;
/** All screens use a London-independent epoch slot, so OBS reloads retain the rundown. */
export function sectionSlot(now: number, count: number): number {
  return count > 0 ? Math.floor(Math.max(0, now) / SECTION_SLOT_MS) % count : 0;
}
/** Never display an unavailable value, even if a stale field remains in the payload. */
export function broadcastValue(metric: Metric): string {
  return metric.status === 'ok' && metric.value !== null ? metric.value : metric.emptyLabel ?? (metric.status === 'no-feed' ? 'No live feed' : 'Not published');
}
