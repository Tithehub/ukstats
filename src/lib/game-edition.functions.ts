import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseEdition, type GameEdition } from "./game-edition";
import { EDITION_ROW, readGameEdition } from "./game-edition.server";

export const getGameEdition = createServerFn({ method: "POST" }).handler(async () => ({
  edition: await readGameEdition(),
}));

export const setGameEdition = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { edition: GameEdition }) => {
    if (d?.edition !== "classic" && d?.edition !== "christmas") throw new Error("Bad edition");
    return { edition: parseEdition(d.edition) };
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Admins only");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabaseAdmin.from as (t: string) => any)("payload_cache").upsert({
      id: EDITION_ROW,
      data: { edition: data.edition, updatedAt: now },
      updated_at: now,
    });
    return error
      ? { ok: false as const, error: "Couldn't save — please try again." }
      : { ok: true as const, edition: data.edition };
  });

export const gameEditionQuery = queryOptions({
  queryKey: ["game-edition"],
  queryFn: () => getGameEdition(),
  staleTime: 60_000,
});
