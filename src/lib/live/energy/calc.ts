/** Pure electricity calculations. Power is MW (an instant); energy is GWh (power over time). */
import type { DemandRow, FuelSeries } from "./parse";

export type FuelGroup = "renewable" | "nuclear" | "fossil" | "storage" | "imports" | "other";

export interface MixItem {
  key: string;
  label: string;
  mw: number;
  share: number;
  group: FuelGroup;
  estimated?: boolean;
}
export interface Flow {
  code: string;
  name: string;
  country: string;
  /** Positive = import into Great Britain, negative = export. */ mw: number;
}
export interface Mix {
  at: string;
  items: MixItem[];
  flows: Flow[];
  /** Generators metered on the transmission system. */
  transmissionMw: number;
  /** Estimated solar counted in the shares, or null when no usable estimate. */
  solarMw: number | null;
  importsMw: number;
  exportsMw: number;
  netImportsMw: number;
  pumpingMw: number;
  /** Everything supplying the system: generation, estimated solar and imports. Shares are of this. */
  supplyMw: number;
  shares: { renewable: number; lowCarbon: number; fossil: number } | null;
}

const DOMESTIC: { key: string; label: string; codes: string[]; group: FuelGroup }[] = [
  { key: "wind", label: "Wind", codes: ["WIND"], group: "renewable" },
  { key: "nuclear", label: "Nuclear", codes: ["NUCLEAR"], group: "nuclear" },
  { key: "gas", label: "Natural gas", codes: ["CCGT", "OCGT"], group: "fossil" },
  { key: "biomass", label: "Biomass", codes: ["BIOMASS"], group: "renewable" },
  { key: "hydro", label: "Hydro", codes: ["NPSHYD"], group: "renewable" },
  { key: "pumped", label: "Pumped storage", codes: ["PS"], group: "storage" },
  { key: "coal", label: "Coal", codes: ["COAL"], group: "fossil" },
  { key: "oil", label: "Oil", codes: ["OIL"], group: "fossil" },
  { key: "other", label: "Other", codes: ["OTHER"], group: "other" },
];
const KNOWN = new Set(DOMESTIC.flatMap((d) => d.codes));

export const INTERCONNECTORS: Record<string, { name: string; country: string }> = {
  INTFR: { name: "IFA", country: "France" },
  INTIFA2: { name: "IFA2", country: "France" },
  INTELEC: { name: "ElecLink", country: "France" },
  INTNED: { name: "BritNed", country: "Netherlands" },
  INTNEM: { name: "Nemo Link", country: "Belgium" },
  INTNSL: { name: "North Sea Link", country: "Norway" },
  INTVKL: { name: "Viking Link", country: "Denmark" },
  INTIRL: { name: "Moyle", country: "Northern Ireland" },
  INTEW: { name: "East–West", country: "Ireland" },
  INTGRNL: { name: "Greenlink", country: "Ireland" },
};

/**
 * The mix at one reading. Each megawatt is counted once: an interconnector is an import or an
 * export, never generation; pumped storage counts only while it generates; negative readings
 * (pumping, exports) are never netted off a fuel.
 */
export function mixAt(series: FuelSeries, i: number, solarMw: number | null): Mix | null {
  const at = series.times[i];
  if (!at) return null;
  const val = (code: string) => series.fuels[code]?.[i] ?? null;
  const items: MixItem[] = [];
  let transmission = 0,
    pumping = 0,
    any = false;
  const add = (key: string, label: string, mw: number, group: FuelGroup, estimated = false) => {
    const found = items.find((x) => x.key === key);
    if (found) found.mw += mw;
    else items.push({ key, label, mw, share: 0, group, ...(estimated ? { estimated } : {}) });
  };
  for (const d of DOMESTIC) {
    const vals = d.codes.map(val).filter((v): v is number => v !== null);
    if (!vals.length) continue;
    any = true;
    const sum = vals.reduce((a, b) => a + b, 0);
    if (d.key === "pumped" && sum < 0) pumping = -sum;
    const mw = Math.max(0, sum);
    transmission += mw;
    add(d.key, d.label, mw, d.group);
  }
  const flows: Flow[] = [];
  let imports = 0,
    exports = 0;
  for (const code of Object.keys(series.fuels).sort()) {
    const v = val(code);
    if (v === null) continue;
    if (code.startsWith("INT")) {
      const meta = INTERCONNECTORS[code];
      flows.push({ code, name: meta?.name ?? code, country: meta?.country ?? "Not stated", mw: v });
      if (v > 0) imports += v;
      else exports += -v;
    } else if (!KNOWN.has(code) && v > 0) {
      // A fuel code the publisher adds later is still generation: keep it under Other rather than drop it.
      any = true;
      transmission += v;
      add("other", "Other", v, "other");
    }
  }
  if (!any) return null;
  if (solarMw !== null) add("solar", "Solar", solarMw, "renewable", true);
  if (flows.length) add("imports", "Imports", imports, "imports");
  const supply = transmission + (solarMw ?? 0) + imports;
  for (const it of items) it.share = supply > 0 ? it.mw / supply : 0;
  const of = (g: FuelGroup) => items.filter((x) => x.group === g).reduce((a, b) => a + b.mw, 0);
  const shares =
    supply > 0
      ? {
          renewable: of("renewable") / supply,
          lowCarbon: (of("renewable") + of("nuclear")) / supply,
          fossil: of("fossil") / supply,
        }
      : null;
  items.sort((a, b) => b.mw - a.mw);
  return {
    at,
    items,
    flows,
    transmissionMw: transmission,
    solarMw,
    importsMw: imports,
    exportsMw: exports,
    netImportsMw: imports - exports,
    pumpingMw: pumping,
    supplyMw: supply,
    shares,
  };
}

export interface Integral {
  gwh: number;
  from: string;
  to: string;
  /** Minutes inside the window with no reading to integrate. */ gapMin: number;
}

/**
 * Energy from timestamped power readings: the area under the line between neighbouring readings.
 * A stretch longer than maxGapMs is left out and reported, never bridged; too many gaps give no figure at all.
 */
export function integrateGWh(
  points: readonly (readonly [t: string, mw: number])[],
  maxGapMs: number,
): Integral | null {
  if (points.length < 2) return null;
  let mwh = 0,
    gap = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    const ms = Date.parse(b[0]) - Date.parse(a[0]);
    if (!(ms > 0)) continue;
    if (ms > maxGapMs) {
      gap += ms;
      continue;
    }
    mwh += ((a[1] + b[1]) / 2) * (ms / 3_600_000);
  }
  const span = Date.parse(points[points.length - 1]![0]) - Date.parse(points[0]![0]);
  // With more than a tenth of the window missing the total would mislead: give no figure.
  if (!(span > 0) || gap > span * 0.1) return null;
  return {
    gwh: mwh / 1000,
    from: points[0]![0],
    to: points[points.length - 1]![0],
    gapMin: Math.round(gap / 60_000),
  };
}

/** Transmission-metered generation at each reading, for one London day. */
export function generationPoints(
  series: FuelSeries,
  day: string,
  dayOf: (t: string) => string,
): [string, number][] {
  const out: [string, number][] = [];
  series.times.forEach((t, i) => {
    if (dayOf(t) !== day) return;
    const m = mixAt(series, i, null);
    if (m) out.push([t, m.transmissionMw]);
  });
  return out;
}

/** Generation plus net imports at each reading inside the window: what the transmission system was supplied with. */
export function supplyPoints(series: FuelSeries, sinceMs: number): [string, number][] {
  const out: [string, number][] = [];
  series.times.forEach((t, i) => {
    if (Date.parse(t) < sinceMs) return;
    const m = mixAt(series, i, null);
    if (m) out.push([t, m.transmissionMw + m.netImportsMw]);
  });
  return out;
}

export interface DemandToday {
  peak: { mw: number; at: string };
  min: { mw: number; at: string };
  gwh: number;
  periods: number;
}

/**
 * Today's demand so far from the settlement periods the publisher has dated today (a London day has
 * 48 periods, 46 or 50 when the clocks change). Each period is a half-hour average, so its energy is MW × 0.5 h.
 */
export function demandToday(rows: readonly DemandRow[], day: string): DemandToday | null {
  const today = rows.filter((r) => r[1] === day);
  if (!today.length) return null;
  let peak = today[0]!,
    min = today[0]!,
    mwh = 0;
  for (const r of today) {
    if (r[3] > peak[3]) peak = r;
    if (r[3] < min[3]) min = r;
    mwh += r[3] * 0.5;
  }
  return {
    peak: { mw: peak[3], at: peak[0] },
    min: { mw: min[3], at: min[0] },
    gwh: mwh / 1000,
    periods: today.length,
  };
}
