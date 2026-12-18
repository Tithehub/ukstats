import { cached, fetchJson, type SourceResult } from "../live-cache.server";
import { londonDay } from "../source";
import {
  demandToday,
  generationPoints,
  integrateGWh,
  mixAt,
  supplyPoints,
  type DemandToday,
  type Integral,
  type Mix,
} from "./calc";
import {
  isCarbon,
  isDemand,
  isFrequency,
  isFuelSeries,
  isPrice,
  isSolar,
  parseCarbon,
  parseDemand,
  parseFrequency,
  parseFuelSummary,
  parsePrice,
  parseSolar,
  type Carbon,
  type DemandRow,
  type Frequency,
  type FuelSeries,
  type Price,
  type Solar,
} from "./parse";
import type { EnergySourceId } from "./sources";

const EL = "https://data.elexon.co.uk/bmrs/api/v1";
const MIN = 60_000;
const stamp = (ms: number, seconds = false) =>
  new Date(ms).toISOString().slice(0, seconds ? 19 : 16) + "Z";

// The publisher gives 5-minute readings only for windows of 12 hours or less (longer windows come back half-hourly),
// so a full day is read as two 12-hour windows. The recent one is required; the older one only extends the day.
const fuelWindow = (fromMs: number, toMs: number) =>
  fetchJson(
    `${EL}/generation/outturn/summary?startTime=${stamp(fromMs)}&endTime=${stamp(toMs)}&includeNegativeGeneration=true&format=json`,
  );
const fuel = () =>
  cached<FuelSeries>({
    id: "live-energy-fuel",
    ttlMs: 2 * MIN,
    valid: isFuelSeries,
    collect: async () => {
      const now = Date.now(),
        half = 12 * 60 * MIN;
      const [older, recent] = await Promise.all([
        fuelWindow(now - 2 * half, now - half),
        fuelWindow(now - half, now),
      ]);
      if (!Array.isArray(recent)) return null;
      return parseFuelSummary(Array.isArray(older) ? [...older, ...recent] : recent);
    },
  });
// With no dates the publisher returns the last four weeks of half-hour periods.
const demand = () =>
  cached<DemandRow[]>({
    id: "live-energy-demand",
    ttlMs: 5 * MIN,
    valid: isDemand,
    collect: async () => parseDemand(await fetchJson(`${EL}/demand/outturn?format=json`)),
  });
const frequency = () =>
  cached<Frequency>({
    id: "live-energy-frequency",
    ttlMs: MIN,
    valid: isFrequency,
    collect: async () =>
      parseFrequency(
        await fetchJson(
          `${EL}/system/frequency?from=${stamp(Date.now() - 10 * MIN, true)}&to=${stamp(Date.now(), true)}&format=json`,
        ),
      ),
  });
const price = () =>
  cached<Price>({
    id: "live-energy-price",
    ttlMs: 5 * MIN,
    valid: isPrice,
    collect: async () =>
      parsePrice(
        await fetchJson(
          `${EL}/balancing/pricing/market-index?from=${stamp(Date.now() - 6 * 60 * MIN)}&to=${stamp(Date.now())}&format=json`,
        ),
      ),
  });
const carbon = () =>
  cached<Carbon>({
    id: "live-energy-carbon",
    ttlMs: 10 * MIN,
    valid: isCarbon,
    collect: async () =>
      parseCarbon(await fetchJson("https://api.carbonintensity.org.uk/intensity")),
  });
const solar = () =>
  cached<Solar>({
    id: "live-energy-solar",
    ttlMs: 10 * MIN,
    valid: isSolar,
    collect: async () => parseSolar(await fetchJson("https://api.pvlive.uk/pvlive/api/v4/gsp/0")),
  });

export interface EnergySnapshot {
  generatedAt: string;
  /** London calendar day the "today" figures cover. */
  today: string;
  mix: Mix | null;
  solar: Solar | null;
  demand: { mw: number; at: string; period: number } | null;
  demandToday: DemandToday | null;
  generatedToday: Integral | null;
  frequency: Frequency | null;
  price: Price | null;
  carbon: Carbon | null;
  health: Record<EnergySourceId, { fetchedAt: string | null; failed: boolean }>;
}

const health = (r: SourceResult<unknown>) => ({ fetchedAt: r.fetchedAt, failed: r.failed });

/** Every current reading, each from its publisher's saved copy. A source that fails keeps its last verified reading and its own time. */
export async function loadEnergyNow(): Promise<EnergySnapshot> {
  const [f, d, fr, p, c, s] = await Promise.all([
    fuel(),
    demand(),
    frequency(),
    price(),
    carbon(),
    solar(),
  ]);
  const now = Date.now();
  const today = londonDay(now);
  const series = f.data;
  const last = series ? series.times.length - 1 : -1;
  const fuelAt = series && last >= 0 ? Date.parse(series.times[last]!) : null;
  // Solar is a half-hour estimate; count it only when it sits within 90 minutes of the fuel reading.
  const solarOk =
    s.data && fuelAt !== null && Math.abs(fuelAt - Date.parse(s.data.at)) <= 90 * MIN
      ? s.data.mw
      : null;
  const mix = series && last >= 0 ? mixAt(series, last, solarOk) : null;
  const latest = d.data?.[d.data.length - 1] ?? null;
  return {
    generatedAt: new Date(now).toISOString(),
    today,
    mix,
    solar: s.data,
    demand: latest ? { mw: latest[3], at: latest[0], period: latest[2] } : null,
    demandToday: d.data ? demandToday(d.data, today) : null,
    // Only when the readings reach back before London midnight, so the total really covers the whole day so far.
    generatedToday:
      series && series.times.some((t) => londonDay(t) < today)
        ? integrateGWh(generationPoints(series, today, londonDay), 15 * MIN)
        : null,
    frequency: fr.data,
    price: p.data,
    carbon: c.data,
    health: {
      fuel: health(f),
      demand: health(d),
      frequency: health(fr),
      price: health(p),
      carbon: health(c),
      solar: health(s),
    },
  };
}

export type EnergyRange = "1h" | "24h" | "7d" | "30d";
export interface EnergyHistory {
  range: EnergyRange;
  /** demand = half-hour national demand; supply = 5-minute generation plus net imports. */
  series: "demand" | "supply";
  source: EnergySourceId;
  stepMs: number;
  points: [t: string, mw: number][];
  fetchedAt: string | null;
  failed: boolean;
}

const SPAN: Record<EnergyRange, number> = {
  "1h": 60 * MIN,
  "24h": 24 * 60 * MIN,
  "7d": 7 * 24 * 60 * MIN,
  "30d": 30 * 24 * 60 * MIN,
};

/** Published readings only: a period the publisher has not issued is simply absent. */
export async function loadEnergyHistory(range: EnergyRange): Promise<EnergyHistory> {
  const since = Date.now() - SPAN[range];
  if (range === "1h") {
    const f = await fuel();
    return {
      range,
      series: "supply",
      source: "fuel",
      stepMs: 5 * MIN,
      points: f.data ? supplyPoints(f.data, since) : [],
      fetchedAt: f.fetchedAt,
      failed: f.failed,
    };
  }
  const d = await demand();
  const points = (d.data ?? [])
    .filter((r) => Date.parse(r[0]) >= since)
    .map((r): [string, number] => [r[0], r[3]]);
  return {
    range,
    series: "demand",
    source: "demand",
    stepMs: 30 * MIN,
    points,
    fetchedAt: d.fetchedAt,
    failed: d.failed,
  };
}
