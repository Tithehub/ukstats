import {
  GatewayError,
  generateSpeech,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
} from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { VOICE_CONFIG } from "./voice-clip-key";
import { saveClip } from "./voice-clips.server";
import { parseVoiceSettings, type VoiceSettings } from "./voice-budget";
import {
  VoiceRefused,
  voiceOnce,
  type Claim,
  type StudioDeps,
  type VoiceResult,
  type VoiceSource,
} from "./voice-studio";

export const SETTINGS_ROW = "voice-settings",
  STATE_ROW = "voice-state";
/** What the last run found, for the Agents page. */
export interface VoiceState {
  lastRun: string | null;
  needed: number;
  ready: number;
  pending: number;
  voiced: number;
  stopped: string | null;
  blockedUntil: string | null;
  blockedWhy: string | null;
}
export const EMPTY_STATE: VoiceState = {
  lastRun: null,
  needed: 0,
  ready: 0,
  pending: 0,
  voiced: 0,
  stopped: null,
  blockedUntil: null,
  blockedWhy: null,
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const cacheTable = () => (supabaseAdmin.from as (t: string) => any)("payload_cache");

export async function readVoiceConfig(): Promise<{ settings: VoiceSettings; state: VoiceState }> {
  const { data } = await cacheTable().select("id, data").in("id", [SETTINGS_ROW, STATE_ROW]);
  const by = new Map<string, unknown>(
    ((data ?? []) as { id: string; data: unknown }[]).map((r) => [r.id, r.data]),
  );
  return {
    settings: parseVoiceSettings(by.get(SETTINGS_ROW)),
    state: { ...EMPTY_STATE, ...((by.get(STATE_ROW) as Partial<VoiceState> | undefined) ?? {}) },
  };
}
export async function writeVoiceSettings(s: VoiceSettings): Promise<boolean> {
  const { error } = await cacheTable().upsert({
    id: SETTINGS_ROW,
    data: s,
    updated_at: new Date().toISOString(),
  });
  return !error;
}
export async function writeVoiceState(s: VoiceState): Promise<void> {
  await cacheTable().upsert({ id: STATE_ROW, data: s, updated_at: new Date().toISOString() });
}

/** The presenter's voice: same model, voice and reading instruction as before (VOICE_CONFIG). Left to finish; never cut short. */
async function generate(line: string): Promise<Uint8Array> {
  try {
    const r = await generateSpeech({
      model: VOICE_CONFIG.model,
      contents: [{ role: "user", parts: [{ text: `${VOICE_CONFIG.instruction}${line}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_CONFIG.voice } } },
      },
    });
    return new Uint8Array(await r.arrayBuffer());
  } catch (e) {
    if (!(e instanceof GatewayError) || e.outcome === "unknown")
      throw new VoiceRefused("unknown", e instanceof Error ? e.message : "no answer");
    if (e instanceof PaymentRequiredError || e instanceof PermissionDeniedError)
      throw new VoiceRefused("credits", e.message);
    if (e instanceof RateLimitError) throw new VoiceRefused("rate", e.message, e.retryAfter);
    throw new VoiceRefused("refused", e.message);
  }
}

const deps: StudioDeps = {
  async claim(key, line, est, dayLimit, monthLimit, source) {
    const { data, error } = await supabaseAdmin.rpc("voice_claim", {
      _key: key,
      _line: line,
      _est: est,
      _day_limit: dayLimit,
      _month_limit: monthLimit,
      _source: source,
    });
    if (error) throw new Error(`voice ledger: ${error.message}`);
    return data as Claim;
  },
  generate,
  save: saveClip,
  async finish(key, f) {
    const now = new Date();
    await supabaseAdmin
      .from("voice_clips")
      .update({
        status: f.status,
        credits: f.credits,
        seconds: f.seconds ?? null,
        bytes: f.bytes ?? null,
        error: f.error ?? null,
        ready_at: f.status === "ready" ? now.toISOString() : null,
        // A refused line waits an hour before it may be tried again (five tries at most).
        retry_after:
          f.status === "failed" ? new Date(now.getTime() + 3_600_000).toISOString() : null,
      })
      .eq("key", key);
  },
};

/** Voice one line through the ledger and limits. Callers decide who may ask; this decides whether it may be made. */
export async function voiceLine(
  raw: string,
  source: VoiceSource,
  cfg?: { settings: VoiceSettings; state: VoiceState },
): Promise<VoiceResult> {
  const { settings, state } = cfg ?? (await readVoiceConfig());
  if (state.blockedUntil && Date.parse(state.blockedUntil) > Date.now())
    return { outcome: "blocked", key: "" };
  const r = await voiceOnce(deps, settings, new Date(), raw, source);
  if (r.stop) {
    // Out of credits or asked to slow down: stop every caller for a while instead of failing line after line.
    const wait = r.stop === "credits" ? 3_600_000 : Math.max(300_000, (r.retryAfterS ?? 0) * 1000);
    await writeVoiceState({
      ...state,
      blockedUntil: new Date(Date.now() + wait).toISOString(),
      blockedWhy:
        r.stop === "credits"
          ? "The voice service refused: credits or permission"
          : "The voice service asked to slow down",
    });
  }
  return r;
}
