/** Shared shapes for every UKStats LIVE module. Pure: safe in the browser and on the server. */

export type LiveStatus = "live" | "delayed" | "estimated" | "unavailable" | "historical";

export const STATUS_LABEL: Record<LiveStatus, string> = {
  live: "Live",
  delayed: "Delayed",
  estimated: "Estimated",
  unavailable: "Unavailable",
  historical: "Historical",
};

export interface LiveSourceInfo {
  id: string;
  publisher: string;
  dataset: string;
  /** Page a reader can open to see the publisher's own figures. */
  url: string;
  licence: string;
  licenceUrl: string;
  /** Attribution wording the licence asks for. */
  attribution: string;
  /** How often the publisher issues a new reading. */
  cadenceMs: number;
  cadenceLabel: string;
  /** Usual wait between a measurement and the publisher releasing it. */
  lagMs: number;
  coverage: string;
  /** The publisher's own figure is an estimate or forecast, not a meter reading. */
  estimated?: boolean;
  limits: string;
}

const DAY = 86_400_000;

/**
 * Status of one reading from the time of its measurement, never from when we fetched it:
 * a source that stops answering goes Delayed on screen by itself.
 */
export function statusOf(
  at: string | null | undefined,
  cadenceMs: number,
  now: number,
  estimated = false,
): LiveStatus {
  if (!at) return "unavailable";
  const age = now - Date.parse(at);
  if (!Number.isFinite(age)) return "unavailable";
  if (age > DAY) return "historical";
  if (age > cadenceMs * 2.5 + 60_000) return "delayed";
  return estimated ? "estimated" : "live";
}

/** Status of a reading from this source, allowing for the publisher's usual release delay. */
export function sourceStatus(
  src: Pick<LiveSourceInfo, "cadenceMs" | "lagMs" | "estimated">,
  at: string | null | undefined,
  now: number,
  estimated?: boolean,
): LiveStatus {
  return statusOf(at, src.cadenceMs + src.lagMs / 2.5, now, estimated ?? src.estimated ?? false);
}

const TIME = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
  timeZoneName: "short",
  hour12: false,
});
const TIME_S = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "Europe/London",
  timeZoneName: "short",
  hour12: false,
});
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Europe/London",
});
const DAY_KEY = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Europe/London",
});

/** Calendar day in London (YYYY-MM-DD) for an instant; handles GMT/BST. */
export function londonDay(at: string | number | Date): string {
  return DAY_KEY.format(new Date(at));
}

/** "14:45 GMT" for a reading taken on `today`, otherwise "12 Dec 2026, 14:45 GMT". Always London time. */
export function fmtMeasured(
  at: string | null | undefined,
  today?: string,
  seconds = false,
): string {
  if (!at) return "no reading";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "no reading";
  const t = (seconds ? TIME_S : TIME).format(d);
  return today && londonDay(d) === today ? t : `${DATE.format(d)}, ${t}`;
}

/** A module on the /live hub: Energy has its own live dashboard, `section` modules are built from published register figures, and `to` modules open an existing page. */
export interface LiveModule {
  id: string;
  name: string;
  summary: string;
  /** Minute-by-minute readings (Energy) rather than dated publications. */
  realtime?: boolean;
  section?: string;
  to?: "/live/energy" | "/countries" | "/world";
}

export const LIVE_MODULES: LiveModule[] = [
  {
    id: "energy",
    name: "Energy",
    summary:
      "Great Britain's electricity: demand, generation by source, grid frequency, imports and carbon intensity.",
    realtime: true,
    to: "/live/energy",
  },
  ...[
    "economy",
    "population",
    "property",
    "weather",
    "transport",
    "employment",
    "healthcare",
    "environment",
    "government",
  ].map((id) => ({ id, name: id[0]!.toUpperCase() + id.slice(1), summary: "", section: id })),
  {
    id: "europe",
    name: "Europe",
    summary:
      "Official figures for over 30 European countries from Eurostat and national publishers, each with its source and date.",
    to: "/countries",
  },
  {
    id: "world",
    name: "World",
    summary:
      "World Bank rankings for every country: economy, population, jobs, health and energy, by year.",
    to: "/world",
  },
];
