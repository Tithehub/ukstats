import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { audioType } from "./voice-clip-key";

const BUCKET = "voice-clips";
const KEEP_MS = 14 * 24 * 60 * 60 * 1000;

/** A saved presenter clip, or null when this line has not been voiced yet. */
export async function readClip(key: string): Promise<Blob | null> {
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(key);
  return error || !data || data.size === 0 ? null : data;
}

/** Save a freshly voiced line so it is never made twice; now and then clear clips older than two weeks. */
export async function saveClip(key: string, bytes: Uint8Array): Promise<void> {
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(key, bytes, { contentType: audioType(bytes), upsert: true, cacheControl: "31536000" });
  if (error) { console.error("voice clip not saved", error.message); return; }
  if (Math.random() > 0.04) return;
  const { data } = await supabaseAdmin.storage.from(BUCKET).list("", { limit: 100, sortBy: { column: "created_at", order: "asc" } });
  const old = (data ?? []).filter((f) => f.created_at && Date.now() - Date.parse(f.created_at) > KEEP_MS).map((f) => f.name);
  if (old.length) await supabaseAdmin.storage.from(BUCKET).remove(old);
}
