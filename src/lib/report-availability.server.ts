// Whether a past day's report exists and can therefore be sold. Server-only; used before any payment is started.
/** True when the combined daily report for that date was built. Throws if the archive cannot be read, so callers refuse rather than guess. */
export async function dailyReportBuilt(date: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("report_editions")
    .select("report_date")
    .eq("edition", "global")
    .eq("kind", "daily")
    .eq("report_date", date)
    .limit(1);
  if (error) throw new Error("Unable to verify checkout eligibility. Please try again.");
  return data.length > 0;
}
