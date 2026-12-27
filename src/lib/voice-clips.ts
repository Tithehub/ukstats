import { speakLine } from "./speech.functions";
import { clipKeyFor } from "./voice-clip-key";
import { currentTurn, isTurn, setVoiceNote, voiceActive, voiceGateOpen } from "./voice-channel";
import { readVoiceKey } from "./voice-key";

const cache = new Map<string, Promise<string | null>>();
let voiceKey: string | null | undefined;
let unauthorised = false;
/** True when the last request to have a new line voiced was refused (visitor without the stream key or an account). */
export const voiceUnauthorised = (): boolean => unauthorised;

function hasSession(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++)
      if (/^sb-.+-auth-token$/.test(localStorage.key(i) ?? "")) return true;
  } catch {
    /* storage unavailable */
  }
  return false;
}
/** Lines found to have no clip, by time: not asked for again for a minute, so a silent line costs one small request, not one per repeat. */
const missed = new Map<string, number>();

async function load(text: string, savedOnly = false): Promise<string | null> {
  // Saved clips first: the same line in the same voice is shared by every visitor and costs nothing to replay.
  try {
    const r = await fetch(`/api/voice/${await clipKeyFor(text)}`);
    if (r.ok) return URL.createObjectURL(await r.blob());
    await r.body?.cancel();
  } catch {
    /* fall through to a fresh clip */
  }
  // Homepage preview never generates, including for administrators and private-key sessions.
  if (savedOnly) return null;
  // Once refused, stop asking: this visitor can only play saved lines.
  if (unauthorised) return null;
  if (voiceKey === undefined) voiceKey = readVoiceKey();
  // Only the private stream link or an administrator can have a line made; a signed-out visitor never asks.
  if (!voiceKey && !hasSession()) {
    unauthorised = true;
    return null;
  }
  const r = await speakLine({ data: { text, voiceKey: voiceKey ?? null } }).catch(() => null);
  if (!r) return null;
  unauthorised = r.error === "Not authorised";
  return r.audio ? `data:audio/wav;base64,${r.audio}` : null;
}

/** Something the page-wide player can play for this line, or null (sound off, not voiced yet, or voice unavailable). */
export function fetchVoiceLine(text: string, savedOnly = false): Promise<string | null> {
  const cacheKey = savedOnly ? `saved:${text}` : text;
  if (!voiceGateOpen()) return Promise.resolve(null);
  const asked = currentTurn();
  // Tell the sound control when the line on air has no voice (not for lines fetched ahead while another is playing).
  const flag = () => {
    if (voiceGateOpen() && isTurn(asked) && !voiceActive()) setVoiceNote("missing");
  };
  if ((missed.get(cacheKey) ?? 0) > Date.now()) {
    flag();
    return Promise.resolve(null);
  }
  let p = cache.get(cacheKey);
  if (!p) {
    // One retry so a single failed clip doesn't leave a silent gap on air.
    p = load(text, savedOnly).then((a) => a ?? (savedOnly || unauthorised ? null : load(text)));
    // Watchdog: a voice request that never answers must not freeze the presenter.
    p = Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), 30_000))]);
    p.then((a) => {
      if (!a) {
        cache.delete(cacheKey);
        if (missed.size > 200) missed.clear();
        missed.set(cacheKey, Date.now() + 60_000);
        flag();
      }
    });
    if (cache.size > 60) {
      const oldest = cache.keys().next().value!;
      void cache.get(oldest)?.then((u) => {
        if (u?.startsWith("blob:")) URL.revokeObjectURL(u);
      });
      cache.delete(oldest);
    }
    cache.set(cacheKey, p);
  }
  return p;
}
