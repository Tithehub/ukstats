import { lineMs } from "./stream-script";

/** Spending rules for presenter voicing, set by an administrator on the Agents page. Limits are ceilings, not targets. */
export interface VoiceSettings {
  /** Master switch: when true nothing new is voiced by anyone; saved clips keep playing. */
  paused: boolean;
  /** Credits allowed on the day voicing ahead first runs (the one-off fill). */
  firstDayLimit: number;
  dailyLimit: number;
  monthlyLimit: number;
  /** London date the first-day allowance applies to; set when voicing ahead first runs. */
  firstDay: string | null;
}
export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  paused: false,
  firstDayLimit: 40,
  dailyLimit: 8,
  monthlyLimit: 150,
  firstDay: null,
};

const limit = (v: unknown, d: number) => {
  const n = Number(v);
  return v !== null && v !== "" && Number.isFinite(n) && n >= 0
    ? Math.min(2000, Math.round(n * 100) / 100)
    : d;
};
export function parseVoiceSettings(raw: unknown): VoiceSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const D = DEFAULT_VOICE_SETTINGS;
  const day = r["firstDay"];
  return {
    paused: r["paused"] === true,
    firstDayLimit: limit(r["firstDayLimit"], D.firstDayLimit),
    dailyLimit: limit(r["dailyLimit"], D.dailyLimit),
    monthlyLimit: limit(r["monthlyLimit"], D.monthlyLimit),
    firstDay: typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null,
  };
}

/** London calendar day, YYYY-MM-DD. */
export const londonDay = (d: Date): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
/** Today's ceiling: the first-day allowance only on the day the first fill runs. */
export const dayLimitFor = (s: VoiceSettings, today: string): number =>
  s.firstDay === today ? s.firstDayLimit : s.dailyLimit;

/** Published price of the presenter's voice: 25 audio units a second at 0.00008 credits each, plus a negligible charge for the words sent. */
export const CREDITS_PER_SECOND = 0.002;
const CREDITS_PER_CHAR = 0.000001;
const round = (n: number) => Math.round(n * 100_000) / 100_000;
export const creditsFor = (seconds: number, chars: number): number =>
  round(seconds * CREDITS_PER_SECOND + chars * CREDITS_PER_CHAR);
/** Reserved before a line is voiced: its on-air time plus a quarter, so the reservation is never below the real cost of a normal read. */
export const estimateCredits = (line: string): number =>
  creditsFor((lineMs(line) / 1000) * 1.25, line.length + 70);

/** Length of a saved clip from its own header; null when it is not a readable WAV. */
export function wavSeconds(b: Uint8Array): number | null {
  if (b.length < 45 || String.fromCharCode(...b.subarray(0, 4)) !== "RIFF") return null;
  const rate = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(28, true);
  return rate > 0 ? (b.length - 44) / rate : null;
}
