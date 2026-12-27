import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cleanPromoChoice, DEFAULT_PROMOS } from "@/lib/live/broadcast-promos";
import { parseYoutubeFigures, type YoutubeFigures } from "@/lib/commercial-settings";

const PROMOS = "broadcast-promos",
  YOUTUBE = "youtube-figures";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = (t: string) => any;

async function readRow(id: string): Promise<unknown> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await (supabaseAdmin.from as Loose)("payload_cache")
      .select("data")
      .eq("id", id)
      .maybeSingle();
    return data?.data ?? null;
  } catch {
    return null;
  }
}
async function writeRow(id: string, data: unknown): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await (supabaseAdmin.from as Loose)("payload_cache").upsert({
    id,
    data,
    updated_at: new Date().toISOString(),
  });
  return !error;
}

/** Which UKStats promotion cards are switched on, and the YouTube figures an administrator entered. Public: both are shown to visitors. */
export const getCommercialSettings = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ promos: string[]; youtube: YoutubeFigures | null }> => {
    const [p, y] = await Promise.all([readRow(PROMOS), readRow(YOUTUBE)]);
    const saved = (p as { ids?: unknown } | null)?.ids;
    return {
      promos: saved === undefined ? DEFAULT_PROMOS : cleanPromoChoice(saved),
      youtube: parseYoutubeFigures(y, new Date().toISOString()) ? (y as YoutubeFigures) : null,
    };
  },
);

export const setPromoChoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { ids: unknown }) => ({ ids: cleanPromoChoice(d?.ids) }))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Admins only");
    return { ok: await writeRow(PROMOS, { ids: data.ids }), ids: data.ids };
  });

export const setYoutubeFigures = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ({ raw: d }))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Admins only");
    const figures = parseYoutubeFigures(data.raw, new Date().toISOString());
    if (!figures)
      return {
        ok: false as const,
        error:
          "Enter the period's start and end dates (not in the future) and at least one figure.",
      };
    return (await writeRow(YOUTUBE, figures))
      ? { ok: true as const }
      : { ok: false as const, error: "Couldn't save — please try again." };
  });

export const commercialSettingsQuery = queryOptions({
  queryKey: ["commercial-settings"],
  queryFn: () => getCommercialSettings(),
  staleTime: 15 * 60_000,
});
