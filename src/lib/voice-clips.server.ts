import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { audioType } from "./voice-clip-key";

const BUCKET = "voice-clips";

/** A saved presenter clip, or null when this line has not been voiced yet. */
export async function readClip(key: string): Promise<Blob | null> {
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(key);
  return error || !data || data.size === 0 ? null : data;
}

/** Save a freshly voiced line so it is never made twice. False when it could not be saved. */
export async function saveClip(key: string, bytes: Uint8Array): Promise<boolean> {
  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(key, bytes, { contentType: audioType(bytes), upsert: true, cacheControl: "31536000" });
  if (error) console.error("voice clip not saved", error.message);
  return !error;
}

/** Remove cleared clips' files. The ledger decides what is cleared (unused for two weeks); nothing is removed by age alone. */
export async function removeClips(keys: string[]): Promise<void> {
  if (keys.length) await supabaseAdmin.storage.from(BUCKET).remove(keys);
}
