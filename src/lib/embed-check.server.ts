import { LIVE_STREAM_ID } from "./brand";

/** Caller-selected videos never cause outbound requests: only the admin-configured stream is checked. */
export async function checkConfiguredEmbed(
  requested: string,
  configured: string,
  fetcher: typeof fetch = fetch,
): Promise<{ ok: boolean }> {
  if (requested !== configured || !/^[\w-]{11}$/.test(configured)) return { ok: false };
  try {
    const r = await fetcher(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${configured}`)}&format=json`,
      { redirect: "error", signal: AbortSignal.timeout(5000) },
    );
    await r.body?.cancel();
    return { ok: r.ok };
  } catch {
    return { ok: false };
  }
}
export async function configuredStream(): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("payload_cache")
    .select("data")
    .eq("id", "live-stream")
    .maybeSingle();
  const stored = data?.data as { id?: unknown } | null;
  return typeof stored?.id === "string" && /^[\w-]{11}$/.test(stored.id)
    ? stored.id
    : LIVE_STREAM_ID;
}
