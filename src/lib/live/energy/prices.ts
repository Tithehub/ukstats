import raw from "./prices.data.json";

/**
 * UK energy price and consumption history: a dated copy of DESNZ's published tables, rebuilt by
 * scripts/build-energy-prices.py. These are yearly statistics, never live readings.
 */
export type PriceGroup = "household" | "business" | "consumption";
export type Fuel = "electricity" | "gas";

export interface PriceSeries {
  id: string;
  group: PriceGroup;
  fuel: Fuel;
  label: string;
  unit: string;
  frequency: "annual";
  /** [year, value] exactly as published (rounded to 4 places). */
  points: [year: number, value: number][];
  publisher: string;
  table: string;
  /** The publisher's own table title, which states the assumptions. */
  tableTitle: string;
  url: string;
  coverage: string;
  /** What the figure is, and what it is not. */
  basis: string;
  published: string | null;
  nextUpdate: string | null;
  dataPeriod: string | null;
  band?: string;
}

const data = raw as unknown as {
  builtAt: string;
  bands: Record<Fuel, [name: string, mwh: string][]>;
  series: PriceSeries[];
};

export const PRICE_SERIES: readonly PriceSeries[] = data.series;
export const PRICE_BANDS = data.bands;
export const PRICES_COPIED_AT = data.builtAt;

export const priceSeries = (id: string): PriceSeries | null =>
  PRICE_SERIES.find((s) => s.id === id) ?? null;
export const latestPoint = (s: PriceSeries): [number, number] | null =>
  s.points[s.points.length - 1] ?? null;

export type PriceRange = "today" | "7d" | "30d" | "12m" | "5y" | "10y" | "20y" | "all";
export const PRICE_RANGES: readonly { id: PriceRange; label: string; years: number | null }[] = [
  { id: "today", label: "Today", years: 0 },
  { id: "7d", label: "7 days", years: 0 },
  { id: "30d", label: "30 days", years: 0 },
  { id: "12m", label: "12 months", years: 0 },
  { id: "5y", label: "5 years", years: 5 },
  { id: "10y", label: "10 years", years: 10 },
  { id: "20y", label: "20 years", years: 20 },
  { id: "all", label: "All", years: null },
];

/** A period can be chosen only when every selected series has at least two published points inside it. */
export function rangeAvailable(range: PriceRange, series: readonly PriceSeries[]): boolean {
  if (!series.length) return false;
  return series.every(
    (s) =>
      sliceRange(s, range).length >= 2 && (range === "all" || rangeYears(range)! < s.points.length),
  );
}

const rangeYears = (range: PriceRange): number | null =>
  PRICE_RANGES.find((r) => r.id === range)?.years ?? null;

/** The last N published years of a series; periods shorter than a year hold nothing, because the data is yearly. */
export function sliceRange(s: PriceSeries, range: PriceRange): [number, number][] {
  const years = rangeYears(range);
  if (years === null) return s.points;
  const last = latestPoint(s);
  if (!last || years <= 0) return [];
  return s.points.filter(([y]) => y > last[0] - years);
}

/** Highest and lowest published values in a series, with their years. */
export function extremes(s: PriceSeries): { peak: [number, number]; low: [number, number] } | null {
  if (!s.points.length) return null;
  let peak = s.points[0]!,
    low = s.points[0]!;
  for (const p of s.points) {
    if (p[1] > peak[1]) peak = p;
    if (p[1] < low[1]) low = p;
  }
  return { peak, low };
}

/** "current" until the publisher's stated next update date passes; then a newer edition is due and the copy says so. */
export function editionStatus(
  s: Pick<PriceSeries, "nextUpdate">,
  todayIso: string,
): "current" | "newer-due" {
  return s.nextUpdate && todayIso >= s.nextUpdate ? "newer-due" : "current";
}

/** Places to print for a unit: prices to 2, pounds whole, energy to 1. */
export function fmtValue(v: number, unit: string): string {
  const d = unit.startsWith("pence") ? 2 : unit.startsWith("£") ? 0 : 1;
  return new Intl.NumberFormat("en-GB", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  }).format(v);
}
