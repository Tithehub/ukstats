// Browser-safe shared types + helpers for the UK statistics register.

export type MetricStatus = "ok" | "unavailable" | "no-feed";

export type Category =
  | "Finance"
  | "Cost of living"
  | "Crime"
  | "Population & migration"
  | "Immigration"
  | "Housing"
  | "Weather"
  | "Defence & security"
  | "National alerts"
  | "NHS & doctors"
  | "Politics & polling"
  | "Irregular immigration & cost";

/** Colour vocabulary used by the issuing bodies' own published scales. */
export type AlertTone = "neutral" | "green" | "yellow" | "amber" | "red" | "crimson";

export type ScaleKind = "terror" | "metoffice" | "flood" | "ukhsa" | "daqi";

/** The official published scale a status metric sits on, reproduced step for step. */
export interface MetricScale {
  kind: ScaleKind;
  /** Who sets the scale and how many steps it has, e.g. "JTAC / MI5 · 5 levels". */
  authority: string;
  steps: { label: string; tone: AlertTone }[];
  /** Index of the current step, or null when the level cannot be read. */
  current: number | null;
}

/** One observation of a published series, reproduced verbatim. */
export interface HistoryPoint {
  label: string;
  value: number;
  formatted: string;
  updated: string | null;
}

export interface HistoryPayload {
  id: string;
  title: string;
  category: Category;
  subcategory: string | null;
  sub: string | null;
  source: string;
  sourceUrl: string;
  seriesTitle: string;
  cadence: string;
  unit: string;
  nextDue: string | null;
  points: HistoryPoint[];
  fetchedAt: string;
  /** Other published series in the same category (links only, no figures). */
  related?: { id: string; title: string }[];
}

/** Up to `max` other series sharing the category; same-subcategory first. Never includes `id` itself. */
export function relatedSeries<
  T extends { id: string; title: string; category: string; subcategory?: string | null },
>(defs: readonly T[], id: string, max = 4): { id: string; title: string }[] {
  const self = defs.find((d) => d.id === id);
  if (!self) return [];
  const same = defs.filter((d) => d.id !== id && d.category === self.category);
  const score = (d: T) => (self.subcategory && d.subcategory === self.subcategory ? 0 : 1);
  return [...same]
    .sort((a, b) => score(a) - score(b))
    .slice(0, max)
    .map((d) => ({ id: d.id, title: d.title }));
}

/** Cost of living groupings, in the order they are shown. */
export const COST_GROUPS: { name: string; blurb: string }[] = [
  { name: "Headline inflation", blurb: "The ONS's own headline consumer price measures." },
  { name: "Household shopping", blurb: "Food, drink, clothing, household goods and eating out." },
  {
    name: "Energy & fuel",
    blurb: "Electricity, gas, motor fuels and the wider housing and fuels division.",
  },
  { name: "Council tax", blurb: "Council tax and rates, as measured inside CPIH." },
  {
    name: "Telephone & internet",
    blurb: "Communication services and telephone equipment price indices.",
  },
  { name: "Water & sewerage", blurb: "Water supply and sewerage collection charges." },
  {
    name: "House prices & rents",
    blurb: "Rents inside the price indices; sale prices sit under Housing.",
  },
  { name: "Travel costs", blurb: "Rail, road and air fares, plus transport as a whole." },
  { name: "Wages", blurb: "Average weekly earnings, for comparison against prices." },
];

export interface Metric {
  id: string;
  category: Category;
  title: string;
  source: string;
  sourceUrl: string;
  /** Formatted headline value exactly as published. Null when no machine-readable feed exists. */
  value: string | null;
  /** Secondary line, e.g. reference period or breakdown. */
  sub: string | null;
  /** Period the figure covers, as published. */
  period: string | null;
  /** ISO date the source published this figure. */
  asOf: string | null;
  /** ISO date/time of the next scheduled release, when the publisher has announced one. */
  nextDue: string | null;
  /** Human description of the publication cadence. */
  cadence: string;
  change: { label: string; dir: "up" | "down" | "flat" } | null;
  /** Same publisher series, same period one year earlier — only when that exact period is published. */
  yearAgo?: { value: string; period: string; diff: string; dir: "up" | "down" | "flat" } | null;
  /** True when the figure is itself a 12-month change, so no second comparison is made. */
  annualChange?: boolean;
  spark: number[];
  status: MetricStatus;
  note: string | null;
  /** Set when the figure is arithmetic on a published total rather than published directly. */
  derivedFrom?: string | null;
  /** Period the money actually relates to, as published. */
  covers?: string | null;
  /** ISO date from which no published figure exists yet. */
  unknownFrom?: string | null;
  /** ISO time since which the publisher has not answered and the last verified figure is being shown. */
  heldSince?: string;
  /** Present when the figure is a status on an official published scale. */
  scale?: MetricScale | null;
  /** Published component parts behind the figure, in the publisher's own order. */
  breakdown?: { label: string; value: number; highlight?: boolean }[] | null;
  /** Wording to show in place of a value when the publisher does not collect this figure. */
  emptyLabel?: string | null;
  /** Cost of living grouping, or another sub-grouping within the category. */
  subcategory?: string | null;
  /** True when the full published series can be loaded for this metric. */
  hasHistory?: boolean;
  /** Label of the first published observation, e.g. "1989 JAN". */
  historyFrom?: string | null;
  /** Number of published observations available. */
  historyPoints?: number | null;
}

export interface StatsPayload {
  metrics: Metric[];
  fetchedAt: string;
}

export const CATEGORIES: Category[] = [
  "Finance",
  "Cost of living",
  "Crime",
  "Population & migration",
  "Immigration",
  "Housing",
  "Weather",
  "Defence & security",
  "National alerts",
  "NHS & doctors",
  "Politics & polling",

  "Irregular immigration & cost",
];

export type Freshness = "fresh" | "ageing" | "overdue" | "unknown";

const DAY = 86_400_000;

export function freshnessOf(m: Metric, now = Date.now()): Freshness {
  if (m.status !== "ok" || !m.asOf) return "unknown";
  if (m.nextDue && new Date(m.nextDue).getTime() < now) return "overdue";
  const basis = m.unknownFrom ?? m.asOf;
  const age = now - new Date(basis).getTime();
  if (age < 7 * DAY) return "fresh";
  if (age < 28 * DAY) return "ageing";
  return "overdue";
}

export function ageLabel(iso: string | null, now = Date.now()): string {
  if (!iso) return "unknown";
  const diff = Math.max(0, now - new Date(iso).getTime());
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return "under 1h old";
  if (hours < 48) return `${hours}h old`;
  const days = Math.floor(diff / DAY);
  if (days < 60) return `${days}d old`;
  return `${Math.floor(days / 30)} months old`;
}

export function dueLabel(iso: string | null, now = Date.now()): string {
  if (!iso) return "no date announced";
  const diff = new Date(iso).getTime() - now;
  const days = Math.round(diff / DAY);
  if (diff < 0) return `overdue by ${Math.abs(days)}d`;
  if (days === 0) return "due today";
  if (days === 1) return "due tomorrow";
  return `due in ${days}d`;
}

/**
 * Publication dates are quoted to the UK day, the same boundary the rest of the
 * register uses. Without an explicit zone the browser formats the instant in the
 * visitor's own clock zone, so a feed published just after UK midnight can print
 * one day apart on the server and in the page — which makes React throw the
 * server-rendered page away and rebuild it.
 */
export function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Europe/London",
  });
}

/** True for metrics that publish a status on an official scale. */
export function isStatusMetric(m: Metric): boolean {
  return Boolean(m.scale);
}

/** The figures pinned to the top of every page, in the publisher's own wording. */
export const VITAL_IDS = [
  "uk-national-debt",
  "uk-cpi",
  "uk-population",
  "uk-net-migration",
  "uk-unemployment",
  "uk-house-prices",
  "uk-irregular-arrivals-ytd",
  "uk-terror-threat",
];
