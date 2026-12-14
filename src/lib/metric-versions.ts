// Version history of published figures (table metric_versions, append-only). Pure: builds the rows a sweep records.
// Two different times are kept apart: the publisher's own publication date (asOf) and the moment UKStats saw the value.
import type { Metric } from "@/lib/uk-stats";

export interface VersionRow {
  scope: string;
  metric_id: string;
  title: string;
  category: string;
  value: string;
  period: string | null;
  publisher_published_at: string | null;
  observed_at: string;
  source: string;
  source_url: string;
  origin: "sweep";
  dedupe_key: string;
}

/** One key per distinct published state of a figure; the same state seen again adds nothing. */
export const versionKey = (
  scope: string,
  m: Pick<Metric, "id" | "period" | "value" | "asOf">,
): string => `${scope}|${m.id}|${m.period ?? ""}|${m.value}|${m.asOf ?? ""}`;

const validDate = (s: string | null): string | null =>
  s && /^\d{4}-\d{2}-\d{2}/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null;

/** Rows for every figure that currently has a real published value. Held (publisher not answering) and derived figures are left out. */
export function versionRows(
  metrics: readonly Metric[],
  observedAtIso: string,
  scope = "uk",
): VersionRow[] {
  return metrics
    .filter((m) => m.status === "ok" && !!m.value && !m.heldSince && !m.derivedFrom)
    .map((m) => ({
      scope,
      metric_id: m.id,
      title: m.title,
      category: m.category,
      value: m.value!,
      period: m.period,
      publisher_published_at: validDate(m.asOf),
      observed_at: observedAtIso,
      source: m.source,
      source_url: m.sourceUrl,
      origin: "sweep" as const,
      dedupe_key: versionKey(scope, m),
    }));
}
