import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/uk-stats";
import { NOT_PUBLISHED_PATH, askRoutes } from "@/lib/not-published";
import {
  DEFINITIONS,
  FOI_DRAFT_ID,
  FOI_PARTS,
  INGREDIENTS,
  METHOD_IF_PUBLISHED,
  PER_CAPITA_CHECKED,
  PER_CAPITA_ID,
  PER_CAPITA_SOURCES,
  PER_CAPITA_STATUS,
  PER_CAPITA_TITLE,
  THREE_MEASURES,
  foiDraft,
  foiDraftAll,
  type OfficialSource,
} from "@/lib/per-capita";

function SourceLink({ source }: { source: OfficialSource }) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 font-mono text-xs text-electric-soft underline"
    >
      {source.publisher} — {source.label} · {fmtDate(source.published)}
      <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
    </a>
  );
}

function CopyText({ text, idle }: { text: () => string; idle: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const label =
    state === "copied"
      ? "Request wording copied"
      : state === "failed"
        ? "Couldn't copy — select the text instead"
        : idle;
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          navigator.clipboard.writeText(text()).then(
            () => setState("copied"),
            () => setState("failed"),
          );
        }}
      >
        {state === "copied" ? <Check /> : <Copy />}
        {label}
      </Button>
      <span role="status" className="sr-only">
        {state === "idle" ? "" : label}
      </span>
    </>
  );
}

const SUB = "mt-8 text-lg font-semibold tracking-tight";
const BODY = "mt-2 max-w-3xl text-sm text-night-muted";

/** Explains counts, shares and rates, and why no rate can be shown. Holds no rate or population. */
export function PerCapitaSection() {
  return (
    <section aria-labelledby={PER_CAPITA_ID} className="wrap-anywhere">
      <h2
        id={PER_CAPITA_ID}
        className="mt-12 scroll-mt-20 border-b border-night-line pb-2 text-2xl font-semibold tracking-tight"
      >
        {PER_CAPITA_TITLE}
      </h2>

      <div className="mt-4 rounded-md border-2 border-dashed border-night-line bg-night-panel p-5">
        <p className="font-mono text-xs uppercase tracking-wider text-night-muted">
          Rate per 100,000 people, by nationality · England and Wales
        </p>
        <p className="mt-2 font-mono text-2xl font-semibold sm:text-3xl">{PER_CAPITA_STATUS}</p>
        <p className="mt-3 max-w-3xl text-sm text-night-muted">
          A population-adjusted rate needs a count of people convicted and a count of people living
          here, for exactly the same group, year and place. Neither is published. The Ministry of
          Justice states that its figures “should not be used to calculate population-based
          conviction rates for UK and foreign nationals”, so UKStats shows no rate, no “times more
          likely” multiplier and no ranking by rate.
        </p>
        <p className="mt-3 font-mono text-xs text-night-muted">
          Sources last checked {fmtDate(PER_CAPITA_CHECKED)}
        </p>
      </div>

      <h3 className={SUB}>Count, share and rate: three different things</h3>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {THREE_MEASURES.map((m) => (
          <article key={m.name} className="min-w-0 rounded-md border border-night-line p-4">
            <h4 className="font-semibold">{m.name}</h4>
            <p className="mt-2 text-sm">{m.plain}</p>
            <p className="mt-2 text-sm text-night-muted">
              <span className="font-semibold text-night-fg">Tells you:</span> {m.answers}
            </p>
            <p className="mt-1 text-sm text-night-muted">
              <span className="font-semibold text-night-fg">Does not tell you:</span> {m.cannot}
            </p>
            <p className="mt-3 font-mono text-xs uppercase tracking-wider">{m.onPage}</p>
          </article>
        ))}
      </div>
      <div className="mt-3 rounded-md bg-night-panel p-4 text-sm">
        <p className="font-semibold">Illustration only — letters, not real groups or figures</p>
        <p className="mt-2 max-w-3xl text-night-muted">
          Suppose group A has more people convicted than group B. If group A is also many times
          larger, its rate can still be lower. A count or a share alone cannot tell you which, and
          the reverse can equally be true. That is why the size of each group — and its mix of ages
          and sexes — has to be known before any two groups are compared.
        </p>
        <p className="mt-2 font-mono text-xs">
          rate per 100,000 = people convicted in the group ÷ people in the group × 100,000
        </p>
      </div>

      <h3 className={SUB}>What a valid rate needs, and what is published</h3>
      <p className={BODY}>
        Each row is one ingredient. All six are needed together; today none of them is complete.
      </p>
      <div className="mt-3 grid gap-3">
        {INGREDIENTS.map((row) => (
          <article key={row.need} className="min-w-0 rounded-md border border-night-line p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="font-semibold">{row.need}</h4>
              <span className="font-mono text-xs uppercase tracking-wider text-night-muted">
                Not available
              </span>
            </div>
            <dl className="mt-3 grid gap-3 text-sm md:grid-cols-3">
              <div>
                <dt className="font-mono text-xs uppercase tracking-wider text-night-muted">
                  Needed
                </dt>
                <dd className="mt-1">{row.required}</dd>
              </div>
              <div>
                <dt className="font-mono text-xs uppercase tracking-wider text-night-muted">
                  Published
                </dt>
                <dd className="mt-1">{row.published}</dd>
              </div>
              <div>
                <dt className="font-mono text-xs uppercase tracking-wider text-night-muted">
                  Why it does not fit
                </dt>
                <dd className="mt-1 text-night-muted">{row.gap}</dd>
              </div>
            </dl>
            <p className="mt-3">
              <SourceLink source={row.source} />
            </p>
          </article>
        ))}
      </div>

      <h3 className={SUB}>Nationality, country of birth, citizenship and immigration status</h3>
      <p className={BODY}>
        These are four different things and are recorded in different places. Only the first appears
        in the conviction tables, so nothing on this page describes people by where they were born,
        their citizenship history or their immigration status.
      </p>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        {DEFINITIONS.map((d) => (
          <div key={d.term} className="min-w-0 rounded-md border border-night-line p-4 text-sm">
            <dt className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">{d.term}</span>
              <span className="font-mono text-xs uppercase tracking-wider text-night-muted">
                {d.inConvictionData ? "In the conviction tables" : "Not in the conviction tables"}
              </span>
            </dt>
            <dd className="mt-2">{d.means}</dd>
            <dd className="mt-2 text-night-muted">
              <span className="font-semibold text-night-fg">Recorded in:</span> {d.recordedIn}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3">
        <SourceLink source={PER_CAPITA_SOURCES.definitions} />
      </p>

      <h3 className={SUB}>Why age and sex matter</h3>
      <p className={BODY}>
        The Ministry of Justice says differences in the make-up of nationality populations,
        “including factors such as age and sex, can influence offending and conviction patterns”,
        and that comparisons which ignore them “may be misleading”. A fair comparison therefore
        compares the same age band and sex in each group. The conviction tables are not broken down
        by age or sex, and no population by nationality, age and sex is published for these years,
        so this adjustment cannot be made.
      </p>

      <h3 className={SUB}>The method UKStats will use if the data is published</h3>
      <ol className="mt-3 grid max-w-3xl list-decimal gap-2 pl-5 text-sm text-night-muted">
        {METHOD_IF_PUBLISHED.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <h3 id={FOI_DRAFT_ID} className={`${SUB} scroll-mt-20`}>
        Draft Freedom of Information request
      </h3>
      <p className={BODY}>
        Anyone can ask a public body for information it holds. These drafts ask for the missing
        ingredients above. They are a starting point: add your name and an address for the reply,
        and send each part to the body named. UKStats has not sent them on your behalf.
      </p>
      <div className="mt-3">
        <CopyText text={foiDraftAll} idle="Copy all three requests" />
      </div>
      <div className="mt-3 grid gap-3">
        {FOI_PARTS.map((part) => {
          const body = askRoutes(part.holder);
          return (
            <article key={part.to} className="min-w-0 rounded-md border border-night-line p-4">
              <h4 className="font-semibold">To: {part.to}</h4>
              <ol className="mt-2 grid list-decimal gap-2 pl-5 text-sm">
                {part.asks.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ol>
              <ul className="mt-3 grid gap-1 text-sm">
                {body.routes.map((r) => (
                  <li key={r.url}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-electric-soft underline"
                    >
                      {r.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-3">
                <CopyText text={() => foiDraft(part)} idle={`Copy the ${part.to} request`} />
              </div>
            </article>
          );
        })}
      </div>
      <Button asChild variant="outline" size="sm" className="mt-4">
        <Link to={NOT_PUBLISHED_PATH}>See everything that is not published and who to ask</Link>
      </Button>
    </section>
  );
}
