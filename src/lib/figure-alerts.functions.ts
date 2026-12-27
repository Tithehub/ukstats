import { createServerFn } from "@tanstack/react-start";
import { parseFigureSignup } from "./figure-alerts";

/** Saves one "email me when this figure updates" sign-up. Public: no account needed. */
export const signUpForFigureUpdates = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const parsed = parseFigureSignup(d);
    if (!parsed) throw new Error("Please enter a valid email address.");
    return parsed;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // A repeat sign-up for the same page is kept as the original entry and date.
    const { error } = await supabaseAdmin
      .from("figure_update_signups")
      .upsert(
        { email: data.email, page: data.page, figure_id: data.figureId },
        { onConflict: "email,page", ignoreDuplicates: true },
      );
    if (error) {
      console.error("figure sign-up failed", error.message);
      return { ok: false as const, error: "We couldn't save that just now. Please try again." };
    }
    return { ok: true as const };
  });
