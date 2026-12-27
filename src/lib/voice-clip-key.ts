import { speakable } from "./stream-script";

/** Bump when the voice or its reading instruction changes, so old clips are never replayed as the new voice. */
export const VOICE_VERSION = "kore-v1";
/** Everything that decides how a line sounds. VOICE_VERSION stands for exactly this set in every clip name; a test fails if one changes without the other. */
export const VOICE_CONFIG = {
  model: "google/gemini-3.1-flash-tts-preview",
  voice: "Kore",
  instruction: "Read this in a calm, clear British television newsreader voice: ",
} as const;

/** The exact text that is voiced: the same clean-up the server applies before speaking. */
export const clipText = (text: string): string => speakable(String(text ?? "")).slice(0, 400);

/** Name of the saved clip for an already cleaned line: same line, same voice → same clip for every visitor. */
export async function clipKey(cleaned: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${VOICE_VERSION}\n${cleaned}`);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
}
export const clipKeyFor = (raw: string): Promise<string> => clipKey(clipText(raw));
export const isClipKey = (s: string): boolean => /^[0-9a-f]{64}$/.test(s);

/** Audio type from the first bytes, so a clip is served as what it really is. */
export function audioType(bytes: Uint8Array): string {
  const tag = String.fromCharCode(...bytes.subarray(0, 4));
  if (tag === "RIFF") return "audio/wav";
  if (tag === "OggS") return "audio/ogg";
  if (tag.startsWith("ID3") || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0))
    return "audio/mpeg";
  return "audio/wav";
}
