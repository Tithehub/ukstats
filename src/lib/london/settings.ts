import { DEFAULT_STRIP, LANDMARKS, STRIP_CHOICES } from "./markers";
import { QUALITIES, type Quality } from "./quality";
import { DEFAULT_VIEW, VIEWS } from "./views";

export const LONDON_SETTINGS_ROW = "london-settings";
export const EFFECTS = [
  "traffic",
  "boats",
  "birds",
  "aircraft",
  "clouds",
  "eye",
  "precipitation",
  "lights",
] as const;
export type Effect = (typeof EFFECTS)[number];
export const EFFECT_LABEL: Record<Effect, string> = {
  traffic: "Buses, taxis and cars",
  boats: "River boats",
  birds: "Birds",
  aircraft: "Distant aircraft",
  clouds: "Moving clouds",
  eye: "London Eye turning",
  precipitation: "Rain and snow",
  lights: "Night lighting",
};

export const HERO_TITLE = "Britain, in numbers.";
export const HERO_TEXT =
  "Understand the nation through live data, official statistics and the stories behind the numbers.";

export interface LondonSettings {
  view: string;
  /** 0.25–2 */
  cameraSpeed: number;
  quality: "auto" | Quality;
  /** 15–60 */
  weatherMinutes: number;
  /** 0–1 */
  motion: number;
  idle: boolean;
  landmarks: Record<string, boolean>;
  effects: Record<Effect, boolean>;
  heroTitle: string;
  heroText: string;
  strip: string[];
}

export const DEFAULT_SETTINGS: LondonSettings = {
  view: DEFAULT_VIEW,
  cameraSpeed: 1,
  quality: "auto",
  weatherMinutes: 30,
  motion: 1,
  idle: true,
  landmarks: Object.fromEntries(LANDMARKS.map((l) => [l.id, true])),
  effects: Object.fromEntries(EFFECTS.map((e) => [e, true])) as Record<Effect, boolean>,
  heroTitle: HERO_TITLE,
  heroText: HERO_TEXT,
  strip: [...DEFAULT_STRIP],
};

const clamp = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const text = (v: unknown, max: number, d: string) => {
  if (typeof v !== "string") return d;
  const t = v.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
  return t || d;
};

/** Anything saved or submitted is forced back inside known choices and ranges. */
export function cleanSettings(raw: unknown): LondonSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  const lm = (r["landmarks"] && typeof r["landmarks"] === "object" ? r["landmarks"] : {}) as Record<
    string,
    unknown
  >;
  const fx = (r["effects"] && typeof r["effects"] === "object" ? r["effects"] : {}) as Record<
    string,
    unknown
  >;
  const strip = Array.isArray(r["strip"])
    ? [
        ...new Set(
          r["strip"].filter((s): s is string => typeof s === "string" && STRIP_CHOICES.includes(s)),
        ),
      ].slice(0, 8)
    : [];
  const q = r["quality"];
  return {
    view: VIEWS.some((v) => v.id === r["view"]) ? (r["view"] as string) : d.view,
    cameraSpeed: clamp(r["cameraSpeed"], 0.25, 2, d.cameraSpeed),
    quality:
      q === "auto" || QUALITIES.includes(q as Quality)
        ? (q as LondonSettings["quality"])
        : d.quality,
    weatherMinutes: Math.round(clamp(r["weatherMinutes"], 15, 60, d.weatherMinutes)),
    motion: clamp(r["motion"], 0, 1, d.motion),
    idle: typeof r["idle"] === "boolean" ? r["idle"] : d.idle,
    landmarks: Object.fromEntries(LANDMARKS.map((l) => [l.id, lm[l.id] !== false])),
    effects: Object.fromEntries(EFFECTS.map((e) => [e, fx[e] !== false])) as Record<
      Effect,
      boolean
    >,
    heroTitle: text(r["heroTitle"], 60, d.heroTitle),
    heroText: text(r["heroText"], 200, d.heroText),
    strip: strip.length ? strip : [...d.strip],
  };
}
