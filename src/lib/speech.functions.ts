import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { voiceKeyMatches } from "./voice-key";
import { clipKey, clipText } from "./voice-clip-key";

const cache = new Map<string, string>();

/** True only for a signed-in administrator. Ordinary accounts can listen to saved lines but never have one made. */
async function isAdmin(): Promise<boolean> {
  const auth = getRequest()?.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const url = process.env["SUPABASE_URL"],
    key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!token || !url || !key) return false;
  const sb = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await sb.auth.getClaims(token);
  const id = data?.claims?.sub;
  if (error || !id) return false;
  const { data: admin } = await sb.rpc("has_role", { _user_id: id, _role: "admin" });
  return admin === true;
}

function toBase64(buf: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000)
    bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** One presenter line as WAV audio (base64). Only the private stream voice key or an administrator can have a new line made, and only through the voice ledger and its spending limits; everyone else plays saved clips from /api/voice. */
export const speakLine = createServerFn({ method: "POST" })
  .inputValidator((d: { text: string; voiceKey?: string | null }) => {
    const text = clipText(String(d?.text ?? ""));
    if (!text) throw new Error("Empty line");
    return { text, voiceKey: typeof d?.voiceKey === "string" ? d.voiceKey.slice(0, 200) : null };
  })
  .handler(async ({ data }): Promise<{ audio: string | null; error: string | null }> => {
    const viaKey = voiceKeyMatches(data.voiceKey, process.env["STREAM_VOICE_KEY"]);
    if (!viaKey && !(await isAdmin().catch(() => false)))
      return { audio: null, error: "Not authorised" };
    const hit = cache.get(data.text);
    if (hit) return { audio: hit, error: null };
    const keep = (bytes: Uint8Array) => {
      const b = toBase64(bytes);
      if (cache.size > 300) cache.clear();
      cache.set(data.text, b);
      return { audio: b, error: null };
    };
    // Saved clips are shared by everyone: a line already voiced is never made (or paid for) twice.
    const { readClip } = await import("./voice-clips.server");
    const saved = await readClip(await clipKey(data.text)).catch(() => null);
    if (saved) return keep(new Uint8Array(await saved.arrayBuffer()));
    const { voiceLine } = await import("./voice-studio.server");
    const r = await voiceLine(data.text, viaKey ? "stream" : "admin").catch(() => null);
    return r?.audio
      ? keep(r.audio)
      : { audio: null, error: `Not voiced (${r?.outcome ?? "ledger unavailable"})` };
  });

/** Admin only: the private OBS link that switches the presenter's voice on. */
export const getStreamVoiceLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ query: string | null }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    const key = process.env["STREAM_VOICE_KEY"];
    if (!isAdmin || !key) return { query: null };
    return { query: `voicekey=${encodeURIComponent(key)}` };
  });
