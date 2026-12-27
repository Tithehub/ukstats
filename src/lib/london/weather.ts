// London weather from MET Norway's Locationforecast (NLOD 2.0 / CC BY 4.0). It is a forecast for the current hour,
// not a station observation, and is always labelled that way.
export const LONDON_WEATHER_ROW = "london-weather-v1";
export const MET_URL =
  "https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=51.5074&lon=-0.1278";
export const MET_ATTRIBUTION = "Forecast for this hour · MET Norway";

export type WeatherKind =
  "clear" | "partly" | "overcast" | "light-rain" | "heavy-rain" | "sleet" | "snow" | "fog";

export const WEATHER_KINDS: readonly WeatherKind[] = [
  "clear",
  "partly",
  "overcast",
  "light-rain",
  "heavy-rain",
  "fog",
  "snow",
];

export interface LondonWeather {
  /** Hour the forecast step covers (ISO). */
  at: string;
  /** When UKStats fetched it (ISO). */
  fetchedAt: string;
  tempC: number;
  windMs: number;
  windFromDeg: number;
  /** 0–1 */
  cloud: number;
  /** 0–1 */
  fog: number;
  precipMm: number;
  symbol: string;
  kind: WeatherKind;
}

export function kindFor(symbol: string, cloud: number, fog: number): WeatherKind {
  const s = symbol.toLowerCase();
  if (s.includes("snow")) return "snow";
  if (s.includes("sleet")) return "sleet";
  if (s.includes("heavyrain")) return "heavy-rain";
  if (s.includes("rain")) return "light-rain";
  if (s.includes("fog") || fog >= 0.5) return "fog";
  if (s.startsWith("cloudy")) return "overcast";
  if (s.startsWith("partlycloudy")) return "partly";
  if (s.startsWith("fair") || s.startsWith("clearsky")) return "clear";
  return cloud > 0.85 ? "overcast" : cloud > 0.3 ? "partly" : "clear";
}

export const KIND_LABEL: Record<WeatherKind, string> = {
  clear: "Clear",
  partly: "Partly cloudy",
  overcast: "Overcast",
  "light-rain": "Light rain",
  "heavy-rain": "Heavy rain",
  sleet: "Sleet",
  snow: "Snow",
  fog: "Fog",
};

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Reads the forecast step covering `now`. Returns null when the reply lacks a usable step — never a guessed value. */
export function parseMet(json: unknown, now: Date): LondonWeather | null {
  const series = (json as { properties?: { timeseries?: unknown } } | null)?.properties?.timeseries;
  if (!Array.isArray(series) || series.length === 0) return null;
  const t = now.getTime();
  type Step = {
    time?: string;
    data?: {
      instant?: { details?: Record<string, unknown> };
      next_1_hours?: { summary?: { symbol_code?: string }; details?: Record<string, unknown> };
    };
  };
  const steps = series as Step[];
  const step =
    steps.find((s) => {
      const at = Date.parse(s.time ?? "");
      return Number.isFinite(at) && at <= t && t < at + 3_600_000;
    }) ?? steps[0];
  const d = step?.data?.instant?.details;
  const at = step?.time;
  if (!d || !at || Math.abs(Date.parse(at) - t) > 3 * 3_600_000) return null;
  const tempC = num(d["air_temperature"]);
  if (tempC === null) return null;
  const cloud = (num(d["cloud_area_fraction"]) ?? 0) / 100;
  const fog = (num(d["fog_area_fraction"]) ?? 0) / 100;
  const symbol = step.data?.next_1_hours?.summary?.symbol_code ?? "";
  return {
    at,
    fetchedAt: now.toISOString(),
    tempC,
    windMs: num(d["wind_speed"]) ?? 0,
    windFromDeg: num(d["wind_from_direction"]) ?? 0,
    cloud,
    fog,
    precipMm: num(step.data?.next_1_hours?.details?.["precipitation_amount"]) ?? 0,
    symbol,
    kind: kindFor(symbol, cloud, fog),
  };
}

/** What the scene draws: each 0–1. */
export interface SceneWeather {
  cloud: number;
  rain: number;
  snow: number;
  fog: number;
  wet: number;
  wind: number;
  windFromDeg: number;
}

export function sceneFor(
  w: Pick<LondonWeather, "kind" | "cloud" | "fog" | "windMs" | "windFromDeg">,
): SceneWeather {
  const k = w.kind;
  const rain = k === "heavy-rain" ? 1 : k === "light-rain" ? 0.45 : k === "sleet" ? 0.5 : 0;
  const snow = k === "snow" ? 0.9 : k === "sleet" ? 0.35 : 0;
  const wet = rain > 0 ? 0.5 + rain * 0.5 : snow > 0 ? 0.4 : 0;
  const cloud = Math.max(
    w.cloud,
    k === "overcast" || rain > 0 || snow > 0 ? 0.9 : k === "fog" ? 0.75 : k === "partly" ? 0.4 : 0,
  );
  const fog = Math.max(
    w.fog,
    k === "fog" ? 0.85 : rain >= 1 ? 0.35 : rain > 0 || snow > 0 ? 0.2 : 0,
  );
  return {
    cloud: Math.min(1, cloud),
    rain,
    snow,
    fog: Math.min(1, fog),
    wet,
    wind: Math.min(1, w.windMs / 15),
    windFromDeg: w.windFromDeg,
  };
}

/** Stand-in conditions for the labelled preview only. */
export function previewWeather(kind: WeatherKind): SceneWeather {
  const cloud = kind === "clear" ? 0.05 : kind === "partly" ? 0.45 : 0.95;
  return sceneFor({ kind, cloud, fog: kind === "fog" ? 0.9 : 0, windMs: 4, windFromDeg: 240 });
}

export const NEUTRAL_WEATHER: SceneWeather = {
  cloud: 0.35,
  rain: 0,
  snow: 0,
  fog: 0,
  wet: 0,
  wind: 0.2,
  windFromDeg: 240,
};

export type WeatherReply =
  | { state: "live"; weather: LondonWeather }
  /** The provider did not answer; this is the last reading that did arrive. */
  | { state: "held"; weather: LondonWeather }
  | { state: "unavailable"; weather: null };

/** A held reading older than this is no longer shown as London's weather. */
export const HELD_MAX_MS = 3 * 3_600_000;

export function replyFor(
  fresh: LondonWeather | null,
  last: LondonWeather | null,
  now: Date,
): WeatherReply {
  if (fresh) return { state: "live", weather: fresh };
  if (last && now.getTime() - Date.parse(last.fetchedAt) < HELD_MAX_MS)
    return { state: "held", weather: last };
  return { state: "unavailable", weather: null };
}
