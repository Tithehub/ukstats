import {
  PNC_SEXUAL_BY_NATIONALITY,
  PNC_SEXUAL_TOTALS,
  PNC_YEARS,
  type PncCell,
} from "./pnc-nationality.data";
import type { Metric } from "./uk-stats";

export const PNC_PATH = "/sexual-offence-convictions-by-nationality";
export const PNC_PUBLISHED = "2026-12-18";
export const PNC_COVERAGE = "England and Wales";
export const PNC_MEASURE = "Conviction occasions on the Police National Computer — not people";
export const PNC_SOURCE = {
  publisher: "Ministry of Justice",
  title: "PNC conviction data by Nationality Adhoc 2020-2025",
  url: "https://www.gov.uk/government/publications/pnc-conviction-data-by-nationality-adhoc-2020-2025",
  tables:
    "https://assets.publishing.service.gov.uk/media/6b240f9dfb80a545f42910ae/PNC-Convictions-by-Nationality-Data-2020-2025.ods",
  factSheet: "https://www.gov.uk/government/news/conviction-data-by-nationality-fact-sheet",
  licence: "Open Government Licence v3.0",
  licenceUrl: "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
} as const;
export const PNC_DETAIL_URL = "/data/pnc-sexual-offence-types-by-nationality.json";
export const UK = "United Kingdom";
export const UNKNOWN = "Unknown";
/** UKStats arithmetic on three published figures; never a sum of individual rows. */
export const OTHER_RECORDED = "All other recorded nationalities";

/** The limits the Ministry of Justice attaches to these tables, in plain words. Shown beside the figures. */
export const PNC_LIMITS: readonly string[] = [
  "These are conviction occasions, not people: someone convicted more than once is counted more than once.",
  "Nationality is recorded by police and is not independently verified. Only the first recorded nationality is used, and some people recorded with a foreign nationality may also be British.",
  "Unknown nationality is not foreign nationality: the Ministry of Justice says the category may include both UK and foreign nationals.",
  "The tables do not show country of birth, ethnicity or immigration status.",
  "Only convictions on the Police National Computer are counted. Offences never reported, and offences that did not end in a conviction, are not here.",
  "Counts above 0 and below 10 are suppressed by the Ministry of Justice and shown as “Suppressed”. UKStats does not work them out.",
  "The Ministry of Justice says the figures should not be used to calculate population-based conviction rates or to compare rates between nationalities. A count in this table says nothing about how likely any individual is to offend.",
];

export type PncYear = (typeof PNC_YEARS)[number];
export const LATEST_YEAR: PncYear = PNC_YEARS[PNC_YEARS.length - 1]!;
const yearIndex = (year: number) => PNC_YEARS.findIndex((y) => y === year);

export const nationalities = (): string[] => Object.keys(PNC_SEXUAL_BY_NATIONALITY);
export const isNationality = (name: string): boolean =>
  Object.prototype.hasOwnProperty.call(PNC_SEXUAL_BY_NATIONALITY, name);

export function totalFor(year: number): number | null {
  return PNC_SEXUAL_TOTALS[yearIndex(year)] ?? null;
}
/** The published cell: a count, "c" (suppressed) or null (not listed that year). */
export function cellFor(name: string, year: number): PncCell {
  if (name === OTHER_RECORDED) return otherRecorded(year);
  const i = yearIndex(year);
  if (i < 0 || !isNationality(name)) return null;
  return PNC_SEXUAL_BY_NATIONALITY[name]?.[i] ?? null;
}
/** Total minus United Kingdom minus Unknown — only when all three are published numbers. */
export function otherRecorded(year: number): number | null {
  const t = totalFor(year);
  const uk = cellFor(UK, year);
  const unknown = cellFor(UNKNOWN, year);
  return typeof t === "number" && typeof uk === "number" && typeof unknown === "number"
    ? t - uk - unknown
    : null;
}
/** Share of that year's published total; null unless the cell is a published number. */
export function shareOf(cell: PncCell, year: number): number | null {
  const t = totalFor(year);
  return typeof cell === "number" && typeof t === "number" && t > 0 ? (cell / t) * 100 : null;
}
/** Change between two published numbers; null when either is suppressed or not listed. */
export function change(now: PncCell, before: PncCell): { diff: number; pct: number | null } | null {
  if (typeof now !== "number" || typeof before !== "number") return null;
  return { diff: now - before, pct: before > 0 ? ((now - before) / before) * 100 : null };
}
export function cellText(cell: PncCell | undefined): string {
  if (cell === "c") return "Suppressed";
  if (cell === null || cell === undefined) return "Not listed";
  return cell.toLocaleString("en-GB");
}
export const pctText = (p: number | null): string => (p === null ? "—" : `${p.toFixed(1)}%`);
export function changeText(c: { diff: number; pct: number | null } | null): string {
  if (!c) return "—";
  const sign = c.diff > 0 ? "+" : "";
  return `${sign}${c.diff.toLocaleString("en-GB")}${c.pct === null ? "" : ` (${sign}${c.pct.toFixed(1)}%)`}`;
}

export interface PncRow {
  name: string;
  cell: PncCell;
  share: number | null;
  change: { diff: number; pct: number | null } | null;
}
/** One row per listed nationality for a year, largest published count first, suppressed after, in name order. */
export function rowsFor(year: number, query = ""): PncRow[] {
  const q = query.trim().toLowerCase();
  const rank = (c: PncCell) => (typeof c === "number" ? 0 : c === "c" ? 1 : 2);
  return nationalities()
    .filter((n) => cellFor(n, year) !== null && (!q || n.toLowerCase().includes(q)))
    .map((name) => {
      const cell = cellFor(name, year);
      return {
        name,
        cell,
        share: shareOf(cell, year),
        change: change(cell, cellFor(name, year - 1)),
      };
    })
    .sort(
      (a, b) =>
        rank(a.cell) - rank(b.cell) ||
        (typeof a.cell === "number" && typeof b.cell === "number" ? b.cell - a.cell : 0) ||
        a.name.localeCompare(b.name),
    );
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvValue = (c: PncCell | undefined) =>
  c === "c" ? "[c] suppressed" : c === null || c === undefined ? "not listed" : c;
const CSV_NOTE = [
  `# ${PNC_SOURCE.publisher}: ${PNC_SOURCE.title}, published ${PNC_PUBLISHED}. ${PNC_SOURCE.licence}.`,
  `# ${PNC_COVERAGE}. ${PNC_MEASURE}. The Ministry of Justice says not suitable for population-based rates.`,
  `# Source: ${PNC_SOURCE.url}`,
];
/** Every nationality and year for the sexual offences group, as published. */
export function groupCsv(): string {
  const head = ["Recorded nationality", ...PNC_YEARS.map(String)];
  const body = nationalities().map((n) => [n, ...PNC_YEARS.map((y) => csvValue(cellFor(n, y)))]);
  const total = ["Total conviction occasions", ...PNC_SEXUAL_TOTALS];
  return [...CSV_NOTE, ...[head, ...body, total].map((r) => r.map(csvCell).join(","))].join("\n");
}

export interface PncDetail {
  offences: string[];
  years: Record<
    string,
    {
      cols: number[];
      total: (number | "c" | null)[];
      rows: Record<string, (number | "c" | null)[]>;
    }
  >;
}
/** The published cell for one offence type; undefined when the offence or nationality is not in that year's table. */
export function detailCell(
  d: PncDetail,
  year: number,
  name: string | null,
  offence: number,
): number | "c" | null | undefined {
  const y = d.years[String(year)];
  if (!y) return undefined;
  const col = y.cols.indexOf(offence);
  if (col < 0) return undefined;
  const row = name === null ? y.total : y.rows[name];
  return row ? row[col] : undefined;
}
export function detailText(c: number | "c" | null | undefined): string {
  if (c === undefined) return "Not listed";
  if (c === null) return "Blank in source";
  return cellText(c);
}
/** Offence-type table for one nationality (or the total row) across every year. */
export function detailCsv(d: PncDetail, name: string | null): string {
  const head = ["Offence type", ...PNC_YEARS.map(String)];
  const body = d.offences.map((o, i) => [
    o,
    ...PNC_YEARS.map((y) => {
      const c = detailCell(d, y, name, i);
      return c === undefined ? "not listed" : c === null ? "blank in source" : csvValue(c);
    }),
  ]);
  return [
    ...CSV_NOTE,
    `# Rows: ${name ?? "Total conviction occasions"}`,
    ...[head, ...body].map((r) => r.map(csvCell).join(",")),
  ].join("\n");
}

const QUALIFIER = `${PNC_COVERAGE} only. Counts conviction occasions, not people; nationality is as recorded by police and not verified. The Ministry of Justice says these figures must not be used for population-based rates.`;

/** Register cards built only from the published snapshot — no network, no estimates. */
export function pncRegisterMetrics(): Metric[] {
  const year = LATEST_YEAR;
  const spark = (name: string | null) =>
    PNC_YEARS.map((y) => (name === null ? totalFor(y) : cellFor(name, y))).filter(
      (v): v is number => typeof v === "number",
    );
  const card = (
    id: string,
    title: string,
    name: string | null,
    note: string,
    derivedFrom?: string,
  ): Metric | null => {
    const now = name === null ? totalFor(year) : cellFor(name, year);
    if (typeof now !== "number") return null;
    const before = name === null ? totalFor(year - 1) : cellFor(name, year - 1);
    const c = change(now, before);
    const share = name === null ? null : shareOf(now, year);
    return {
      id,
      category: "Crime",
      subcategory: "Convictions by recorded nationality",
      title,
      source: "Ministry of Justice — Police National Computer extract",
      sourceUrl: PNC_SOURCE.url,
      value: now.toLocaleString("en-GB"),
      sub: `${PNC_COVERAGE} · conviction occasions, not people${share === null ? "" : ` · ${pctText(share)} of the ${year} total`}`,
      period: String(year),
      asOf: PNC_PUBLISHED,
      nextDue: null,
      cadence: "One-off (ad hoc) release — no further edition announced",
      yearAgo:
        c && typeof before === "number" && c.diff !== 0
          ? {
              value: before.toLocaleString("en-GB"),
              period: String(year - 1),
              diff: `${Math.abs(c.diff).toLocaleString("en-GB")}${c.pct === null ? "" : ` (${Math.abs(c.pct).toFixed(1)}%)`}`,
              dir: c.diff > 0 ? "up" : "down",
            }
          : null,
      change: c
        ? {
            label: `${changeText(c)} vs ${year - 1}`,
            dir: c.diff > 0 ? "up" : c.diff < 0 ? "down" : "flat",
          }
        : null,
      spark: spark(name),
      status: "ok",
      note: `${note} ${QUALIFIER}`,
      ...(derivedFrom ? { derivedFrom } : {}),
    };
  };
  return [
    card(
      "uk-pnc-sexual-convictions-total",
      "Sexual offence conviction occasions, England and Wales",
      null,
      "Every recorded nationality, United Kingdom included.",
    ),
    card(
      "uk-pnc-sexual-convictions-uk",
      "Sexual offence conviction occasions, England and Wales — police-recorded UK nationality",
      UK,
      "Rows recorded as United Kingdom.",
    ),
    card(
      "uk-pnc-sexual-convictions-other",
      "Sexual offence conviction occasions, England and Wales — all other police-recorded nationalities",
      OTHER_RECORDED,
      "Unknown nationality is not included here and must not be read as foreign.",
      "Published total minus the published United Kingdom and Unknown rows",
    ),
    card(
      "uk-pnc-sexual-convictions-unknown",
      "Sexual offence conviction occasions, England and Wales — nationality unknown, not foreign",
      UNKNOWN,
      "No nationality was found on the record; the group may include UK and foreign nationals.",
    ),
  ].filter((m): m is Metric => m !== null);
}

/** Factual one-line summaries for tickers and share text; each carries its own qualification. */
export function pncHeadlines(): string[] {
  const y = LATEST_YEAR;
  const t = totalFor(y);
  const uk = cellFor(UK, y);
  const other = otherRecorded(y);
  const unknown = cellFor(UNKNOWN, y);
  if (typeof t !== "number") return [];
  const n = (v: number) => v.toLocaleString("en-GB");
  const lines = [
    `Ministry of Justice: ${n(t)} sexual offence conviction occasions recorded on the Police National Computer in ${PNC_COVERAGE} in ${y} — occasions, not people`,
  ];
  if (typeof uk === "number" && typeof other === "number" && typeof unknown === "number")
    lines.push(
      `Of those ${y} conviction occasions, ${n(uk)} were recorded with UK nationality, ${n(other)} with another nationality and ${n(unknown)} unknown — nationality is police-recorded and unverified`,
    );
  return lines;
}

/** Add the snapshot cards to a register payload without changing the payload it was given. */
export function withPncFigures<T extends { metrics: Metric[] }>(payload: T): T {
  const have = new Set(payload.metrics.map((m) => m.id));
  const extra = pncRegisterMetrics().filter((m) => !have.has(m.id));
  return extra.length ? { ...payload, metrics: [...payload.metrics, ...extra] } : payload;
}
