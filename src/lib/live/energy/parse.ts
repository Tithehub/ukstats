/** Pure parsers for the electricity feeds. Each returns null when the answer is not in the documented shape. */

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const iso = (v: unknown): string | null =>
  typeof v === "string" && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : null;
const rows = (j: unknown): unknown[] | null =>
  isObj(j) && Array.isArray(j["data"]) ? j["data"] : null;

/** Five-minute readings per fuel code, oldest first. A fuel missing from a reading stays null. */
export interface FuelSeries {
  times: string[];
  fuels: Record<string, (number | null)[]>;
}

export function parseFuelSummary(j: unknown): FuelSeries | null {
  if (!Array.isArray(j)) return null;
  const byTime = new Map<string, Record<string, number>>();
  for (const r of j) {
    if (!isObj(r)) continue;
    const t = iso(r["startTime"]);
    const d = r["data"];
    if (!t || !Array.isArray(d)) continue;
    const at: Record<string, number> = {};
    for (const f of d) {
      if (!isObj(f)) continue;
      const code = f["fuelType"],
        mw = num(f["generation"]);
      if (typeof code === "string" && /^[A-Z0-9]{2,10}$/.test(code) && mw !== null) at[code] = mw;
    }
    if (Object.keys(at).length) byTime.set(t, at);
  }
  if (!byTime.size) return null;
  const times = [...byTime.keys()].sort();
  const codes = new Set<string>();
  for (const v of byTime.values()) for (const c of Object.keys(v)) codes.add(c);
  const fuels: Record<string, (number | null)[]> = {};
  for (const c of codes) fuels[c] = times.map((t) => byTime.get(t)?.[c] ?? null);
  return { times, fuels };
}

export const isFuelSeries = (d: unknown): boolean =>
  isObj(d) && Array.isArray(d["times"]) && isObj(d["fuels"]);

/** One settlement period: [start, settlement date (London), period number, national demand MW]. */
export type DemandRow = [t: string, date: string, period: number, mw: number];

export function parseDemand(j: unknown): DemandRow[] | null {
  const d = rows(j);
  if (!d) return null;
  const byTime = new Map<string, DemandRow>();
  for (const r of d) {
    if (!isObj(r)) continue;
    const t = iso(r["startTime"]),
      mw = num(r["initialDemandOutturn"]),
      p = num(r["settlementPeriod"]),
      date = r["settlementDate"];
    if (
      !t ||
      mw === null ||
      mw <= 0 ||
      p === null ||
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    )
      continue;
    byTime.set(t, [t, date, p, mw]);
  }
  if (!byTime.size) return null;
  return [...byTime.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

export const isDemand = (d: unknown): boolean =>
  Array.isArray(d) && d.length > 0 && Array.isArray(d[0]) && d[0].length === 4;

export interface Frequency {
  hz: number;
  at: string;
}

/** Newest plausible reading; the grid runs near 50 Hz, so anything outside 45–55 is rejected as a feed error. */
export function parseFrequency(j: unknown): Frequency | null {
  const d = rows(j);
  if (!d) return null;
  let best: Frequency | null = null;
  for (const r of d) {
    if (!isObj(r)) continue;
    const at = iso(r["measurementTime"]),
      hz = num(r["frequency"]);
    if (!at || hz === null || hz < 45 || hz > 55) continue;
    if (!best || at > best.at) best = { hz, at };
  }
  return best;
}

export const isFrequency = (d: unknown): boolean =>
  isObj(d) && typeof d["hz"] === "number" && typeof d["at"] === "string";

export interface Price {
  price: number;
  volumeMWh: number;
  at: string;
  date: string;
  period: number;
}

/** Newest APX market index price that had trades behind it; periods with no volume carry no price. */
export function parsePrice(j: unknown): Price | null {
  const d = rows(j);
  if (!d) return null;
  let best: Price | null = null;
  for (const r of d) {
    if (!isObj(r) || r["dataProvider"] !== "APXMIDP") continue;
    const at = iso(r["startTime"]),
      price = num(r["price"]),
      vol = num(r["volume"]),
      period = num(r["settlementPeriod"]),
      date = r["settlementDate"];
    if (
      !at ||
      price === null ||
      vol === null ||
      vol <= 0 ||
      period === null ||
      typeof date !== "string"
    )
      continue;
    if (!best || at > best.at) best = { price, volumeMWh: vol, at, date, period };
  }
  return best;
}

export const isPrice = (d: unknown): boolean =>
  isObj(d) && typeof d["price"] === "number" && typeof d["at"] === "string";

export interface Carbon {
  gPerKWh: number;
  kind: "actual" | "forecast";
  index: string | null;
  from: string;
  to: string;
}

export function parseCarbon(j: unknown): Carbon | null {
  const d = rows(j);
  const r = d?.[0];
  if (!isObj(r) || !isObj(r["intensity"])) return null;
  const from = iso(r["from"]),
    to = iso(r["to"]);
  const actual = num(r["intensity"]["actual"]),
    forecast = num(r["intensity"]["forecast"]);
  const g = actual ?? forecast;
  if (!from || !to || g === null || g < 0) return null;
  const index = r["intensity"]["index"];
  return {
    gPerKWh: g,
    kind: actual !== null ? "actual" : "forecast",
    index: typeof index === "string" ? index : null,
    from,
    to,
  };
}

export const isCarbon = (d: unknown): boolean =>
  isObj(d) && typeof d["gPerKWh"] === "number" && typeof d["from"] === "string";

export interface Solar {
  mw: number;
  at: string;
}

export function parseSolar(j: unknown): Solar | null {
  if (!isObj(j) || !Array.isArray(j["meta"]) || !Array.isArray(j["data"])) return null;
  const ti = j["meta"].indexOf("datetime_gmt"),
    mi = j["meta"].indexOf("generation_mw");
  if (ti < 0 || mi < 0) return null;
  let best: Solar | null = null;
  for (const r of j["data"]) {
    if (!Array.isArray(r)) continue;
    const at = iso(r[ti]),
      mw = num(r[mi]);
    if (!at || mw === null || mw < 0) continue;
    if (!best || at > best.at) best = { mw, at };
  }
  return best;
}

export const isSolar = (d: unknown): boolean =>
  isObj(d) && typeof d["mw"] === "number" && typeof d["at"] === "string";
