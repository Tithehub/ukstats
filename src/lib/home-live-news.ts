import type { ReportItem } from "./news-reports";
import { tickerItems } from "./stream-ticker";

export function articleUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
/** Reuse on-air deduplication, then attach only the publisher's own valid article link. */
export function homepageHeadlines(reports: ReportItem[]): ReportItem[] {
  return tickerItems([], reports).flatMap((item) => {
    const report = reports.find((r) => `${r.publisher}: ${r.title}` === item.text);
    return report && articleUrl(report.link) ? [report] : [];
  });
}
/** LIVE describes the working virtual newsroom clock, never an external transmission. */
export function newsroomLive(
  lastTick: number | null,
  now: number,
  visible: boolean,
  failed: boolean,
): boolean {
  return visible && !failed && lastTick !== null && now >= lastTick && now - lastTick < 4000;
}
export function newsHeld(fetchedAt: string, now: number): boolean {
  const time = Date.parse(fetchedAt);
  return !Number.isFinite(time) || now < time || now - time > 20 * 60_000;
}
