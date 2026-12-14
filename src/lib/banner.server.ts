/**
 * Server-only banner checks read uploaded pictures from our private folder.
 * Sponsor-submitted external addresses are never fetched.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CANT_READ_MESSAGE,
  bannerProblem,
  pictureProblem,
  type PictureKind,
  readImageSize,
  type ImageSize,
} from "@/lib/banner-image";
import { BANNER_BUCKET } from "@/lib/banner-paths";

export type BannerCheck = { ok: true; size: ImageSize } | { ok: false; message: string };

/** The size rule, applied to real file bytes. */
export function checkBannerBytes(bytes: Uint8Array): BannerCheck {
  const size = readImageSize(bytes);
  if (!size) return { ok: false, message: CANT_READ_MESSAGE };
  const problem = bannerProblem(size, bytes.length);
  return problem ? { ok: false, message: problem } : { ok: true, size };
}

/** Read a file the sponsor already uploaded to their own folder, and check it. */
export async function checkBannerUpload(admin: SupabaseClient, path: string): Promise<BannerCheck> {
  const { data, error } = await admin.storage.from(BANNER_BUCKET).download(path);
  if (error || !data) return { ok: false, message: CANT_READ_MESSAGE };
  const bytes = new Uint8Array(await data.arrayBuffer());
  return checkBannerBytes(bytes);
}

/** Check an uploaded logo or stream picture from its real bytes. */
export async function checkPictureUpload(
  admin: SupabaseClient,
  path: string,
  kind: PictureKind,
): Promise<BannerCheck> {
  const { data } = await admin.storage.from(BANNER_BUCKET).download(path);
  if (!data) return { ok: false, message: CANT_READ_MESSAGE };
  const bytes = new Uint8Array(await data.arrayBuffer());
  const size = readImageSize(bytes);
  const problem = pictureProblem(kind, size, bytes.length);
  return problem || !size
    ? { ok: false, message: problem ?? CANT_READ_MESSAGE }
    : { ok: true, size };
}
