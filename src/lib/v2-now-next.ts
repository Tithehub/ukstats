// What the UKStats broadcast is showing now and next, worked out from the same timetable and inputs the broadcast uses. Pure; display only — it never drives the broadcast.
import { COUNTRIES } from "@/lib/countries";
import type { GoldTable } from "@/lib/gold";
import { FEATURED_STORY } from "@/lib/featured-story.data";
import type { ReportItem } from "@/lib/news-reports";
import { buildRundown, goldSegment } from "@/lib/stream-rundown";
import { buildUkHour, COUNTRY_SLOT_MS, HOUR_MS, positionAt, ukSlotAt, worldCountryAt } from "@/lib/stream-schedule";
import type { Metric } from "@/lib/uk-stats";
import type { OfficialWarning } from "@/lib/unrest";

export interface NowNext { now: string; next: string; world: boolean }
const WORLD = "Around the world — other countries";

export function nowNext(input: { now: Date; metrics: Metric[]; warnings: OfficialWarning[]; reports: ReportItem[]; emergencyPlanes: number | null; gold: GoldTable | null }): NowNext | null {
  const pos = positionAt(input.now);
  if (pos.mode === "world") {
    const at = worldCountryAt(COUNTRIES.map((c) => c.name), pos);
    const last = pos.msIntoHour >= HOUR_MS - COUNTRY_SLOT_MS;
    return { now: COUNTRIES[at.index]!.name, next: last ? "United Kingdom — top of the hour" : COUNTRIES[at.next]!.name, world: true };
  }
  const rundown = buildRundown({ metrics: input.metrics, warnings: input.warnings, reports: input.reports, emergencyPlanes: input.emergencyPlanes, now: input.now, featured: FEATURED_STORY, siteSections: true })
    .map((x) => (x.id === "gold" ? goldSegment(input.gold) : x));
  const hour = buildUkHour(rundown, pos.hourIndex);
  if (!hour.length) return null;
  const at = ukSlotAt(hour, pos.msIntoHour);
  // After the last UK slot: part 1 runs the order again in depth, part 2 hands over to the other countries.
  const next = hour[at.index + 1]?.seg.title ?? (pos.ukPart === 1 ? hour[0]!.seg.title : WORLD);
  return { now: hour[at.index]!.seg.title, next, world: false };
}
