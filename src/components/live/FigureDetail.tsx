import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, X } from "lucide-react";
import { ShareRow } from "@/components/ShareRow";
import { ageLabel, dueLabel, fmtDate, type Metric } from "@/lib/uk-stats";
import { broadcastValue } from "@/lib/live/section-broadcast";

const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric";
const act = `inline-flex min-h-11 items-center gap-2 rounded-lg border border-night-line px-4 text-[14px] font-semibold text-night-fg hover:border-electric hover:bg-night-panel ${ring}`;

/** One figure opened over the broadcast: its dates and the existing pages about it. Adds no history, comparison or figure of its own. */
export function FigureDetail({
  metric,
  related,
  now,
  onClose,
  onPick,
}: {
  metric: Metric | null;
  related: Metric[];
  now: number;
  onClose: () => void;
  onPick: (m: Metric) => void;
}) {
  return (
    <Dialog.Root
      open={!!metric}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        {metric ? (
          <Dialog.Content
            data-figure-detail
            className="fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-night-line bg-night/97 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-night-fg shadow-2xl backdrop-blur-md data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom motion-reduce:animate-none md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-[46rem] md:max-w-[92vw] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=open]:fade-in-0 min-[2800px]:[zoom:1.6]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-electric-soft">
                  {metric.category} · published official figure
                </p>
                <Dialog.Title className="mt-1 text-[22px] font-bold leading-tight text-balance">
                  {metric.title}
                </Dialog.Title>
              </div>
              <Dialog.Close
                aria-label="Close and return to the broadcast"
                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full text-night-muted hover:bg-night-panel hover:text-night-fg ${ring}`}
              >
                <X aria-hidden="true" className="size-5" />
              </Dialog.Close>
            </div>
            <p className="mt-3 break-words font-mono text-[40px] font-semibold leading-tight text-electric-soft">
              {broadcastValue(metric)}
            </p>
            {metric.status === "ok" && metric.change ? (
              <p className="mt-1 text-[15px] text-stream-yellow">{metric.change.label}</p>
            ) : null}
            {metric.sub ? (
              <p className="mt-2 text-[15px] leading-snug text-night-muted">{metric.sub}</p>
            ) : null}
            <Dialog.Description asChild>
              <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 border-t border-night-line pt-3 text-[14px]">
                <dt className="text-night-muted">Source</dt>
                <dd>{metric.source}</dd>
                <dt className="text-night-muted">Reference period</dt>
                <dd>{metric.period ?? "Not published"}</dd>
                <dt className="text-night-muted">Published</dt>
                <dd>
                  {metric.asOf
                    ? `${fmtDate(metric.asOf)} · ${ageLabel(metric.asOf, now)}`
                    : "Not published"}
                </dd>
                <dt className="text-night-muted">Next release</dt>
                <dd>
                  {metric.nextDue ? fmtDate(metric.nextDue) : "Not announced"} ·{" "}
                  {dueLabel(metric.nextDue, now)}
                </dd>
                <dt className="text-night-muted">Cadence</dt>
                <dd>{metric.cadence}</dd>
              </dl>
            </Dialog.Description>
            {metric.heldSince ? (
              <p className="mt-2 text-[14px] text-stream-yellow">
                Last verified figure · publisher unavailable since {fmtDate(metric.heldSince)}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={metric.sourceUrl} target="_blank" rel="noopener noreferrer" className={act}>
                Official source
                <ExternalLink aria-hidden="true" className="size-4" />
              </a>
              <Link to="/explained/$metricId" params={{ metricId: metric.id }} className={act}>
                Explainer
              </Link>
              {metric.hasHistory ? (
                <Link to="/history/$metricId" params={{ metricId: metric.id }} className={act}>
                  History{metric.historyFrom ? ` since ${metric.historyFrom}` : ""}
                </Link>
              ) : null}
            </div>
            {related.length ? (
              <section aria-label="Related figures in this section" className="mt-5">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-night-muted">
                  Compare with related figures
                </h3>
                <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {related.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => onPick(m)}
                        className={`flex min-h-14 w-full flex-col items-start rounded-lg border border-night-line bg-night-panel/60 px-3 py-2 text-left hover:border-electric ${ring}`}
                      >
                        <span className="line-clamp-1 text-[13px] text-night-muted">{m.title}</span>
                        <span className="font-mono text-[15px] font-semibold">
                          {broadcastValue(m)}
                          {m.status === "ok" && m.period ? (
                            <span className="ml-2 text-[12px] font-normal text-night-muted">
                              {m.period}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <ShareRow
              path={`/explained/${metric.id}`}
              title={`${metric.title}: ${broadcastValue(metric)} — ${metric.source}`}
              className="mt-5"
            />
            <Dialog.Close className={`${act} mt-5 w-full justify-center bg-night-panel`}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              Return to the broadcast
            </Dialog.Close>
          </Dialog.Content>
        ) : null}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
