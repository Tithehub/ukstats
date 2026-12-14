import type { ReactNode } from "react";
import {
  STATUS_LABEL,
  fmtMeasured,
  sourceStatus,
  type LiveSourceInfo,
  type LiveStatus,
} from "@/lib/live/source";

const TONE: Record<LiveStatus, string> = {
  live: "border-fresh/50 bg-fresh/15 text-fresh",
  estimated: "border-electric/50 bg-electric/15 text-electric-soft",
  delayed: "border-ageing/60 bg-ageing/15 text-ageing",
  historical: "border-night-line bg-night text-night-muted",
  unavailable: "border-overdue/60 bg-overdue/15 text-overdue",
};
const DOT: Record<LiveStatus, string> = {
  live: "bg-fresh",
  estimated: "bg-electric",
  delayed: "bg-ageing",
  historical: "bg-night-muted",
  unavailable: "bg-overdue",
};

export function FreshnessBadge({ status, big = false }: { status: LiveStatus; big?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-mono font-semibold uppercase tracking-wider ${big ? "px-3 py-1 text-[18px]" : "px-2 py-0.5 text-[10px]"} ${TONE[status]}`}
    >
      <span
        aria-hidden="true"
        className={`rounded-full ${big ? "size-3" : "size-1.5"} ${DOT[status]}`}
      />
      {STATUS_LABEL[status]}
      {status === "delayed" ? " · stale" : ""}
    </span>
  );
}

export interface MetricProps {
  label: string;
  /** Already formatted; null when the source has no verified reading. */
  value: string | null;
  unit: string;
  /** Unit spelled out for screen readers. */
  unitSpoken: string;
  at: string | null;
  source: LiveSourceInfo;
  /** Overrides the source default, e.g. a share that includes an estimate. */
  estimated?: boolean;
  note?: ReactNode;
  now: number;
  today: string;
}

/** One reading with its unit, measurement time, status and source. */
export function LiveMetric({
  label,
  value,
  unit,
  unitSpoken,
  at,
  source,
  estimated,
  note,
  now,
  today,
}: MetricProps) {
  const status = value === null ? "unavailable" : sourceStatus(source, at, now, estimated);
  const when = fmtMeasured(at, today);
  return (
    <article className="flex min-w-0 flex-col gap-2 rounded-xl border border-night-line bg-night-panel p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <h3 className="min-w-0 text-[13px] font-medium leading-snug text-night-muted">{label}</h3>
        <FreshnessBadge status={status} />
      </div>
      <p
        className="font-mono text-3xl font-semibold tracking-tight text-night-fg"
        aria-hidden="true"
      >
        {value ?? "—"}
        {value !== null ? (
          <span className="ml-1.5 text-base font-medium text-night-muted">{unit}</span>
        ) : null}
      </p>
      <p className="sr-only">
        {value === null
          ? `${label}: no verified reading available.`
          : `${label}: ${value} ${unitSpoken}, measured ${when}, status ${STATUS_LABEL[status]}.`}
      </p>
      {note ? <p className="text-[12px] leading-snug text-night-muted">{note}</p> : null}
      <p className="mt-auto font-mono text-[11px] leading-snug text-night-muted">
        {value === null ? "No verified reading" : `Measured ${when}`} ·{" "}
        <a
          className="underline decoration-night-line underline-offset-2 hover:text-electric-soft"
          href={source.url}
          target="_blank"
          rel="noreferrer"
        >
          {source.publisher}
        </a>
      </p>
    </article>
  );
}
