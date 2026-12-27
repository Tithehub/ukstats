// Pure: what the broadcast's bottom ticker carries and what it is called. Publisher wording is kept verbatim.
import type { OfficialWarning } from "./unrest";
import type { ReportItem } from "./news-reports";

export interface TickerItem {
  text: string;
  official: boolean;
  /** What kind of item this is, shown on its chip. */ tag: string;
}

/** News counts as breaking for this long after its publisher posted it. */
export const BREAKING_MS = 2 * 60 * 60_000;
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Official travel advice first, then headlines; the same headline from two feeds is carried once. */
export function tickerItems(warnings: OfficialWarning[], reports: ReportItem[]): TickerItem[] {
  const seen = new Set<string>();
  const once = (key: string) => (seen.has(key) ? false : (seen.add(key), true));
  return [
    ...warnings
      .filter((w) => w.mentionsUnrest)
      .slice(0, 6)
      .filter((w) => once(norm(`${w.country} ${w.text}`)))
      .map((w) => ({
        text: `${w.source} · ${w.country}: ${w.text}`,
        official: true,
        tag: "Travel advice",
      })),
    ...reports
      .slice(0, 10)
      .filter((r) => once(norm(r.title)))
      .map((r) => ({
        text: `${r.publisher}: ${r.title}`,
        official: r.official,
        tag: r.official ? "Police notice" : "News",
      })),
  ];
}

/** "Breaking news" only while a news headline is genuinely new; routine official updates never make it breaking. */
export function tickerLabel(
  reports: ReportItem[],
  now: number,
): "Breaking news" | "Latest updates" {
  return reports
    .slice(0, 10)
    .some(
      (r) =>
        !r.official &&
        now - Date.parse(r.published) >= 0 &&
        now - Date.parse(r.published) <= BREAKING_MS,
    )
    ? "Breaking news"
    : "Latest updates";
}
