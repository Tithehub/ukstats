import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { statsQuery } from "@/components/stream/BroadcastView";
import { flightsQuery } from "@/lib/flights.functions";
import { goldQuery } from "@/lib/gold.functions";
import { newsReportsQuery } from "@/lib/news-reports.functions";
import { unrestQuery } from "@/lib/unrest.functions";
import type { StatsPayload } from "@/lib/uk-stats";
import { nowNext, type NowNext } from "@/lib/v2-now-next";

/** "Now / Next" for the control centre. Mounted only while the panel is open; it reads what the broadcast has already loaded and never requests anything itself. */
export function V2NowNext() {
  const qc = useQueryClient();
  const [nn, setNn] = useState<NowNext | null>(null);
  useEffect(() => {
    const read = () => {
      const planes = qc.getQueryData(flightsQuery(true).queryKey)?.planes;
      setNn(
        nowNext({
          now: new Date(),
          metrics: qc.getQueryData<StatsPayload>(statsQuery.queryKey)?.metrics ?? [],
          warnings: qc.getQueryData(unrestQuery().queryKey)?.warnings ?? [],
          reports: qc.getQueryData(newsReportsQuery(true).queryKey)?.items ?? [],
          emergencyPlanes: planes
            ? planes.filter((p) => p[7] === "7500" || p[7] === "7600" || p[7] === "7700").length
            : null,
          gold: qc.getQueryData(goldQuery().queryKey)?.table ?? null,
        }),
      );
    };
    read();
    const t = window.setInterval(read, 5000);
    return () => window.clearInterval(t);
  }, [qc]);
  if (!nn) return null;
  return (
    <dl
      className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[13px]"
      aria-live="off"
    >
      <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-electric-soft">
        On now
      </dt>
      <dd className="truncate text-night-fg">{nn.now}</dd>
      <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-night-muted">
        Next
      </dt>
      <dd className="truncate text-night-muted">{nn.next}</dd>
    </dl>
  );
}
