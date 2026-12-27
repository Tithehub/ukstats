/** Eurostat half-yearly energy prices by country. Pure: parser and table builder only. */
export interface EuropeDef {
  id: "hh-elec" | "biz-elec" | "hh-gas" | "biz-gas";
  dataset: string;
  band: string;
  tax: "I_TAX" | "X_VAT";
  label: string;
  basis: string;
}

export const EUROPE_DEFS: readonly EuropeDef[] = [
  {
    id: "hh-elec",
    dataset: "nrg_pc_204",
    band: "KWH2500-4999",
    tax: "I_TAX",
    label: "Household electricity",
    basis: "Households using 2,500 to 4,999 kWh a year. All taxes and levies included.",
  },
  {
    id: "biz-elec",
    dataset: "nrg_pc_205",
    band: "MWH500-1999",
    tax: "X_VAT",
    label: "Business electricity",
    basis:
      "Non-household users of 500 to 1,999 MWh a year. Excludes VAT and other recoverable taxes.",
  },
  {
    id: "hh-gas",
    dataset: "nrg_pc_202",
    band: "GJ20-199",
    tax: "I_TAX",
    label: "Household gas",
    basis: "Households using 20 to 199 GJ a year. All taxes and levies included.",
  },
  {
    id: "biz-gas",
    dataset: "nrg_pc_203",
    band: "GJ1000-9999",
    tax: "X_VAT",
    label: "Business gas",
    basis:
      "Non-household users of 1,000 to 9,999 GJ a year. Excludes VAT and other recoverable taxes.",
  },
];

export const europeUrl = (d: EuropeDef) =>
  `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/${d.dataset}?format=JSON&lang=EN&lastTimePeriod=3&currency=EUR&unit=KWH&nrg_cons=${d.band}&tax=${d.tax}`;
export const europePage = (d: EuropeDef) =>
  `https://ec.europa.eu/eurostat/databrowser/view/${d.dataset}/default/table`;

export interface EuropeRow {
  geo: string;
  name: string;
  /** Euro per kWh, as published; null when Eurostat has no figure for the period. */ value:
    number | null;
  flag: string | null;
}
export interface EuropeTable {
  id: EuropeDef["id"];
  period: string;
  updated: string | null;
  rows: EuropeRow[];
  eu: EuropeRow | null;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const AGGREGATE = /^(EU|EA)/;

/**
 * Reads one Eurostat answer (already filtered to one band and tax level) into the newest half-year
 * that has figures. Countries with no figure for that half-year stay null: never carried forward.
 */
export function parseEurope(id: EuropeDef["id"], j: unknown): EuropeTable | null {
  if (
    !isObj(j) ||
    !Array.isArray(j["id"]) ||
    !Array.isArray(j["size"]) ||
    !isObj(j["dimension"]) ||
    !isObj(j["value"])
  )
    return null;
  const ids = j["id"] as unknown[],
    size = j["size"] as unknown[];
  const gi = ids.indexOf("geo"),
    ti = ids.indexOf("time");
  if (gi < 0 || ti !== ids.length - 1 || gi !== ids.length - 2) return null;
  if (size.some((n, i) => typeof n !== "number" || (i < gi && n !== 1))) return null;
  const cat = (name: string) => {
    const d = (j["dimension"] as Record<string, unknown>)[name];
    return isObj(d) && isObj(d["category"]) ? d["category"] : null;
  };
  const g = cat("geo"),
    t = cat("time");
  if (!g || !t || !isObj(g["index"]) || !isObj(t["index"])) return null;
  const labels = isObj(g["label"]) ? g["label"] : {};
  const times = Object.entries(t["index"])
    .filter((e): e is [string, number] => typeof e[1] === "number")
    .sort((a, b) => a[1] - b[1]);
  const geos = Object.entries(g["index"]).filter(
    (e): e is [string, number] => typeof e[1] === "number",
  );
  const nT = size[ti] as number;
  if (times.length !== nT || !geos.length) return null;
  const values = j["value"],
    status = isObj(j["status"]) ? j["status"] : {};
  const at = (gIdx: number, tIdx: number) => {
    const v = values[String(gIdx * nT + tIdx)];
    return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;
  };
  for (let k = times.length - 1; k >= 0; k--) {
    const [period, tIdx] = times[k]!;
    const all = geos.map(([geo, gIdx]): EuropeRow => {
      const f = status[String(gIdx * nT + tIdx)];
      return {
        geo,
        name: typeof labels[geo] === "string" ? (labels[geo] as string) : geo,
        value: at(gIdx, tIdx),
        flag: typeof f === "string" ? f : null,
      };
    });
    const rows = all.filter((r) => !AGGREGATE.test(r.geo));
    if (rows.filter((r) => r.value !== null).length < 5) continue;
    rows.sort(
      (a, b) =>
        (a.value === null ? 1 : b.value === null ? -1 : a.value - b.value) ||
        a.name.localeCompare(b.name),
    );
    const eu = all.find((r) => r.geo === "EU27_2020") ?? null;
    return {
      id,
      period,
      updated: typeof j["updated"] === "string" ? j["updated"] : null,
      rows,
      eu:
        eu && eu.value !== null
          ? { ...eu, name: "European Union (27 countries), as published" }
          : null,
    };
  }
  return null;
}

/** "2026-S1" → "January to June 2026". */
export function periodLabel(p: string): string {
  const m = /^(\d{4})-S([12])$/.exec(p);
  return m ? `${m[2] === "1" ? "January to June" : "July to December"} ${m[1]}` : p;
}
