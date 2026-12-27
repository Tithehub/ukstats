import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { cleanCounts, declaresAutomation } from "@/lib/sponsor-meter";

/** Adds a browser's sponsor card counts to the day's totals. Public by design (visitors are not signed in), so it trusts nothing: shapes are checked, counts capped per send, unknown sponsors ignored by the database, and declared automated browsers saved as nothing. */
export const recordSponsorCounts = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => ({ rows: cleanCounts((d as { rows?: unknown } | null)?.rows) }))
  .handler(async ({ data }): Promise<{ saved: number }> => {
    if (!data.rows.length || declaresAutomation(getRequestHeader("user-agent")))
      return { saved: 0 };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("add_sponsor_counts", { _rows: data.rows as never });
    if (error) {
      console.error("sponsor counts not saved", error.message);
      return { saved: 0 };
    }
    return { saved: data.rows.length };
  });
