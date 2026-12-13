import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { voiceKeyMatches } from "./voice-key";
import { clipKey, clipText } from "./voice-clip-key";

const cache = new Map<string, string>();

async function signedIn(): Promise<boolean> {
  const auth = getRequest()?.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!token || !url || !key) return false;
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getClaims(token);
  return !error && !!data?.claims?.sub;
}

function toBase64(buf: Uint8Array): string {
  let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Turns one presenter line into WAV audio (base64). Allowed for signed-in users or the private stream voice key. */
export const speakLine = createServerFn({ method: "POST" })
  .inputValidator((d: { text: string; voiceKey?: string | null }) => {
    const text = clipText(String(d?.text ?? ""));
    if (!text) throw new Error("Empty line");
    return { text, voiceKey: typeof d?.voiceKey === "string" ? d.voiceKey.slice(0, 200) : null };
  })
  .handler(async ({ data }): Promise<{ audio: string | null; error: string | null }> => {
    const ok = voiceKeyMatches(data.voiceKey, process.env["STREAM_VOICE_KEY"]) || (await signedIn().catch(() => false));
    if (!ok) return { audio: null, error: "Not authorised" };
    const hit = cache.get(data.text);
    if (hit) return { audio: hit, error: null };
    // Saved clips are shared by everyone: a line already voiced is never made (or paid for) twice.
    const { readClip, saveClip } = await import("./voice-clips.server");
    const clip = await clipKey(data.text);
    const saved = await readClip(clip).catch(() => null);
    if (saved) { const b = toBase64(new Uint8Array(await saved.arrayBuffer())); cache.set(data.text, b); return { audio: b, error: null }; }
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) return { audio: null, error: "Voice not configured" };
    const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3.1-flash-tts-preview",
        contents: [{ role: "user", parts: [{ text: `Read this in a calm, clear British television newsreader voice: ${data.text}` }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } } },
        stream_format: "audio",
      }),
    });
    if (!res.ok) { await res.body?.cancel(); return { audio: null, error: `Voice unavailable (${res.status})` }; }
    const buf = new Uint8Array(await res.arrayBuffer());
    const b64 = toBase64(buf);
    await saveClip(clip, buf).catch(() => undefined);
    if (cache.size > 300) cache.clear();
    cache.set(data.text, b64);
    return { audio: b64, error: null };
  });

/** Admin only: the private OBS link that switches the presenter's voice on. */
export const getStreamVoiceLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ query: string | null }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const key = process.env["STREAM_VOICE_KEY"];
    if (!isAdmin || !key) return { query: null };
    return { query: `voicekey=${encodeURIComponent(key)}` };
  });
