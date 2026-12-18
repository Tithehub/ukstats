import { clipKey, clipText } from "./voice-clip-key";
import {
  creditsFor,
  dayLimitFor,
  estimateCredits,
  londonDay,
  wavSeconds,
  type VoiceSettings,
} from "./voice-budget";

/** Answer from the ledger when a line is reserved. Only "claimed" allows voicing. */
export type Claim =
  "claimed" | "ready" | "making" | "unknown" | "backoff" | "day_limit" | "month_limit";
export type VoiceOutcome = Claim | "voiced" | "paused" | "failed" | "blocked" | "empty";
export type VoiceSource = "job" | "stream" | "admin";

/** Why the voice service did not return audio. "unknown" = it may have been made and charged, so it is never replayed automatically. */
export class VoiceRefused extends Error {
  constructor(
    public kind: "refused" | "credits" | "rate" | "unknown",
    message: string,
    public retryAfterS?: number,
  ) {
    super(message);
  }
}
export interface Finish {
  status: "ready" | "failed" | "unknown";
  credits: number | null;
  seconds?: number;
  bytes?: number;
  error?: string;
}
export interface StudioDeps {
  claim(
    key: string,
    line: string,
    est: number,
    dayLimit: number,
    monthLimit: number,
    source: VoiceSource,
  ): Promise<Claim>;
  generate(line: string): Promise<Uint8Array>;
  save(key: string, bytes: Uint8Array): Promise<boolean>;
  finish(key: string, f: Finish): Promise<void>;
}
export interface VoiceResult {
  outcome: VoiceOutcome;
  key: string;
  audio?: Uint8Array;
  stop?: "credits" | "rate";
  retryAfterS?: number;
}

/**
 * The one place a presenter line is voiced. Order matters: reserve in the ledger (which also enforces the limits and
 * stops a second request voicing the same line), then voice, save, and record what it really cost.
 */
export async function voiceOnce(
  deps: StudioDeps,
  s: VoiceSettings,
  now: Date,
  raw: string,
  source: VoiceSource,
): Promise<VoiceResult> {
  const line = clipText(raw);
  if (!line) return { outcome: "empty", key: "" };
  const key = await clipKey(line);
  if (s.paused) return { outcome: "paused", key };
  const est = estimateCredits(line);
  const claim = await deps.claim(
    key,
    line,
    est,
    dayLimitFor(s, londonDay(now)),
    s.monthlyLimit,
    source,
  );
  if (claim !== "claimed") return { outcome: claim, key };
  let audio: Uint8Array;
  try {
    audio = await deps.generate(line);
  } catch (e) {
    const r =
      e instanceof VoiceRefused
        ? e
        : new VoiceRefused("unknown", e instanceof Error ? e.message : "no answer");
    // No answer or a broken one: it may have been made and charged, so keep the reservation and never try again by itself.
    if (r.kind === "unknown") {
      await deps.finish(key, { status: "unknown", credits: null, error: r.message.slice(0, 300) });
      return { outcome: "unknown", key };
    }
    await deps.finish(key, { status: "failed", credits: 0, error: r.message.slice(0, 300) });
    return {
      outcome: "failed",
      key,
      ...(r.kind === "refused" ? {} : { stop: r.kind }),
      ...(r.retryAfterS ? { retryAfterS: r.retryAfterS } : {}),
    };
  }
  const seconds = wavSeconds(audio);
  // Audio came back, so it was charged: record the cost even when the clip turns out unusable or cannot be saved.
  const credits = seconds ? creditsFor(seconds, line.length + 70) : est;
  if (!seconds || seconds < 0.3) {
    await deps.finish(key, { status: "failed", credits, error: "Unreadable audio returned" });
    return { outcome: "failed", key };
  }
  if (!(await deps.save(key, audio))) {
    await deps.finish(key, { status: "failed", credits, error: "Clip could not be saved" });
    return { outcome: "failed", key };
  }
  await deps.finish(key, {
    status: "ready",
    credits,
    seconds: Math.round(seconds * 100) / 100,
    bytes: audio.length,
  });
  return { outcome: "voiced", key, audio };
}
