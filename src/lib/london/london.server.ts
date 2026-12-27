import {
  cleanSettings,
  DEFAULT_SETTINGS,
  LONDON_SETTINGS_ROW,
  type LondonSettings,
} from "./settings";
import {
  LONDON_WEATHER_ROW,
  MET_URL,
  parseMet,
  replyFor,
  type LondonWeather,
  type WeatherReply,
} from "./weather";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = (t: string) => any;

async function readRow(id: string): Promise<unknown> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await (supabaseAdmin.from as Loose)("payload_cache")
      .select("data")
      .eq("id", id)
      .maybeSingle();
    return data?.data ?? null;
  } catch {
    return null;
  }
}
async function writeRow(id: string, data: unknown): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin.from as Loose)("payload_cache").upsert({
      id,
      data,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

export async function loadLondonSettings(): Promise<LondonSettings> {
  const raw = await readRow(LONDON_SETTINGS_ROW);
  return raw ? cleanSettings(raw) : DEFAULT_SETTINGS;
}
export async function saveLondonSettings(s: LondonSettings): Promise<boolean> {
  return writeRow(LONDON_SETTINGS_ROW, s);
}

interface Saved {
  weather: LondonWeather;
  /** When the provider was last asked, whether or not it answered. */
  askedAt?: string;
}

/**
 * London's weather for every visitor from one saved reading. The provider is asked again only when the saved
 * reading is older than the refresh interval; if it does not answer, the last reading is kept for a few hours
 * and marked as held, and after that no weather is shown at all.
 */
export async function loadLondonWeather(minutes: number, now = new Date()): Promise<WeatherReply> {
  const saved = (await readRow(LONDON_WEATHER_ROW)) as Saved | null;
  const last = saved?.weather && typeof saved.weather.tempC === "number" ? saved.weather : null;
  const asked = Date.parse(saved?.askedAt ?? last?.fetchedAt ?? "");
  const wait = Math.min(60, Math.max(15, minutes)) * 60_000;
  if (last && Number.isFinite(asked) && now.getTime() - asked < wait)
    return now.getTime() - Date.parse(last.fetchedAt) < wait * 1.5
      ? { state: "live", weather: last }
      : replyFor(null, last, now);
  let fresh: LondonWeather | null = null;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 7000);
    // MET Norway asks every client to identify itself and to cache rather than poll.
    const res = await fetch(MET_URL, {
      headers: {
        "User-Agent": "ukstats.co.uk ukstatsglobal@gmail.com",
        Accept: "application/json",
      },
      signal: ctl.signal,
    });
    clearTimeout(timer);
    if (res.ok) fresh = parseMet(await res.json(), now);
    else await res.body?.cancel();
  } catch {
    fresh = null;
  }
  if (fresh)
    await writeRow(LONDON_WEATHER_ROW, {
      weather: fresh,
      askedAt: now.toISOString(),
    } satisfies Saved);
  else if (last)
    await writeRow(LONDON_WEATHER_ROW, {
      weather: last,
      askedAt: now.toISOString(),
    } satisfies Saved);
  return replyFor(fresh, last, now);
}
