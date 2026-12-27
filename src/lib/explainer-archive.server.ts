import type { ArchivedFigure } from "@/lib/explainer-redirects";

/** The last figure recorded for an id that has since left the live register, so its page keeps working. Never a new or estimated value. */
export async function archivedFigure(id: string): Promise<ArchivedFigure | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("metric_snapshots")
    .select("metric_id,title,category,value,period,as_of,source,source_url,updated_at")
    .eq("metric_id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.metric_id,
    title: data.title,
    category: data.category,
    value: data.value,
    period: data.period,
    asOf: data.as_of,
    source: data.source,
    sourceUrl: data.source_url,
    recordedAt: data.updated_at,
  };
}
