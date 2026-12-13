import { speakLine } from "./speech.functions";
import { clipKeyFor } from "./voice-clip-key";
import { voiceGateOpen } from "./voice-channel";
import { readVoiceKey } from "./voice-key";

const cache = new Map<string, Promise<string | null>>();
let voiceKey: string | null | undefined;
let unauthorised = false;
/** True when the last request to have a new line voiced was refused (visitor without the stream key or an account). */
export const voiceUnauthorised = (): boolean => unauthorised;

async function load(text: string): Promise<string | null> {
  // Saved clips first: the same line in the same voice is shared by every visitor and costs nothing to replay.
  try {
    const r = await fetch(`/api/voice/${await clipKeyFor(text)}`);
    if (r.ok) return URL.createObjectURL(await r.blob());
    await r.body?.cancel();
  } catch { /* fall through to a fresh clip */ }
  // Once refused, stop asking: this visitor can only play saved lines.
  if (unauthorised) return null;
  if (voiceKey === undefined) voiceKey = readVoiceKey();
  const r = await speakLine({ data: { text, voiceKey: voiceKey ?? null } }).catch(() => null);
  if (!r) return null;
  unauthorised = r.error === "Not authorised";
  return r.audio ? `data:audio/wav;base64,${r.audio}` : null;
}

/** Something the page-wide player can play for this line, or null (sound off, not voiced yet, or voice unavailable). */
export function fetchVoiceLine(text: string): Promise<string | null> {
  if (!voiceGateOpen()) return Promise.resolve(null);
  let p = cache.get(text);
  if (!p) {
    // One retry so a single failed clip doesn't leave a silent gap on air.
    p = load(text).then((a) => a ?? (unauthorised ? null : load(text)));
    // Watchdog: a voice request that never answers must not freeze the presenter.
    p = Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), 30_000))]);
    p.then((a) => { if (!a) cache.delete(text); });
    if (cache.size > 60) {
      const oldest = cache.keys().next().value!;
      void cache.get(oldest)?.then((u) => { if (u?.startsWith("blob:")) URL.revokeObjectURL(u); });
      cache.delete(oldest);
    }
    cache.set(text, p);
  }
  return p;
}
