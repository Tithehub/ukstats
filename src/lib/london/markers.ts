import type { Metric } from "@/lib/uk-stats";

export interface Landmark {
  id: string;
  name: string;
  topic: string;
  lat: number;
  lon: number;
  /** Height of the label anchor above the ground, metres. */
  y: number;
  /** Existing UKStats figures, by register id. Nothing here is typed in by hand. */
  metricIds: string[];
  section:
    | { label: string; to: "/live/$section"; section: string }
    | { label: string; to: "/live/energy" | "/register" };
  /** Views in which the marker may appear even if it is far away. */
  far?: boolean;
}

export const LANDMARKS: readonly Landmark[] = [
  {
    id: "westminster",
    name: "Westminster",
    topic: "Government and public finances",
    lat: 51.4994,
    lon: -0.1248,
    y: 62,
    metricIds: ["uk-national-debt", "uk-net-borrowing", "uk-debt-gdp"],
    section: { label: "Government LIVE", to: "/live/$section", section: "government" },
  },
  {
    id: "big-ben",
    name: "Big Ben",
    topic: "National indicators",
    lat: 51.5007,
    lon: -0.12457,
    y: 104,
    metricIds: ["uk-population", "uk-gdp", "uk-unemployment"],
    section: { label: "All UK statistics", to: "/register" },
  },
  {
    id: "london-eye",
    name: "London Eye",
    topic: "Population and migration",
    lat: 51.50332,
    lon: -0.1196,
    y: 146,
    metricIds: ["uk-population", "uk-net-migration"],
    section: { label: "Population LIVE", to: "/live/$section", section: "population" },
  },
  {
    id: "thames",
    name: "River Thames",
    topic: "Environment",
    lat: 51.4992,
    lon: -0.1222,
    y: 6,
    metricIds: ["uk-flood-warnings", "uk-air-quality"],
    section: { label: "Environment LIVE", to: "/live/$section", section: "environment" },
  },
  {
    id: "bank",
    name: "Bank of England",
    topic: "Inflation and the economy",
    lat: 51.5142,
    lon: -0.0885,
    y: 70,
    metricIds: ["uk-cpi", "uk-cpih", "uk-gdp"],
    section: { label: "Economy LIVE", to: "/live/$section", section: "economy" },
    far: true,
  },
  {
    id: "canary-wharf",
    name: "Canary Wharf",
    topic: "Jobs and business",
    lat: 51.5049,
    lon: -0.0195,
    y: 250,
    metricIds: ["uk-unemployment", "uk-gdp"],
    section: { label: "Employment LIVE", to: "/live/$section", section: "employment" },
    far: true,
  },
];

/** Indicators offered for the strip; the administrator's choice is filtered against this list. */
export const STRIP_CHOICES: readonly string[] = [
  "uk-population",
  "uk-cpi",
  "uk-gdp",
  "uk-unemployment",
  "uk-national-debt",
  "uk-debt-gdp",
  "uk-net-borrowing",
  "uk-cpi-electricity",
  "uk-cpi-gas",
  "uk-net-migration",
];
export const DEFAULT_STRIP: readonly string[] = [
  "uk-population",
  "uk-cpi",
  "uk-gdp",
  "uk-unemployment",
  "uk-national-debt",
  "uk-cpi-electricity",
];

export interface StatLine {
  id: string;
  title: string;
  value: string;
  period: string | null;
  change: string | null;
  yearAgo: string | null;
  source: string;
  sourceUrl: string;
  asOf: string | null;
  nextDue: string | null;
  note: string | null;
}

/** Only figures the register currently holds with a published value; anything else is simply left out. */
export function statLines(ids: readonly string[], metrics: readonly Metric[]): StatLine[] {
  const out: StatLine[] = [];
  for (const id of ids) {
    const m = metrics.find((x) => x.id === id);
    if (!m || m.value === null || m.status !== "ok") continue;
    out.push({
      id: m.id,
      title: m.title,
      value: m.value,
      period: m.period,
      change: m.change?.label ?? null,
      yearAgo: m.yearAgo ? `${m.yearAgo.value} (${m.yearAgo.period})` : null,
      source: m.source,
      sourceUrl: m.sourceUrl,
      asOf: m.asOf,
      nextDue: m.nextDue,
      note: m.heldSince ? "Publisher not answering; last verified figure shown." : null,
    });
  }
  return out;
}
