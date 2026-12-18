import { DEFAULT_EDITION, parseEdition, type GameEdition } from "./game-edition";

export const EDITION_ROW = "game-edition";

/** The edition an admin last chose; the default when nothing is stored or the read fails. */
export async function readGameEdition(): Promise<GameEdition> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabaseAdmin.from as (t: string) => any)("payload_cache")
      .select("data")
      .eq("id", EDITION_ROW)
      .maybeSingle();
    return parseEdition(data?.data?.edition);
  } catch {
    return DEFAULT_EDITION;
  }
}
