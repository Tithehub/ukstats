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
import { CENSUS_PASSPORTS } from "@/lib/per-capita-population.data";
import {
  CENSUS_YEAR,
  allYearRates,
  passportRates,
  rateText,
  wholeText,
  type GroupRate,
  type YearRates,
} from "@/lib/per-capita-rates";
import { PNC_SOURCE, cellText } from "@/lib/pnc-nationality";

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

const TAG = "font-mono text-xs uppercase tracking-wider text-night-muted";

function GroupCell({ g }: { g: GroupRate }) {
  return (
    <div className="min-w-0 rounded-md bg-night-panel p-3">
      <p className={TAG}>{g.name}</p>
      <p className="mt-1 font-mono text-2xl font-semibold">{rateText(g.rate)}</p>
      <p className="font-mono text-xs text-night-muted">
        occasions per 100,000 {g.denominator.label.replace(/^Non-/, "non-")}
        {g.range ? ` · range ${rateText(g.range[0])} to ${rateText(g.range[1])}` : ""}
      </p>
      <dl className="mt-3 grid gap-1 text-sm">
        <div>
          <dt className="inline font-semibold">Conviction occasions: </dt>
          <dd className="inline">{cellText(g.count)}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">{g.denominator.label}: </dt>
          <dd className="inline">{wholeText(g.denominator.population)}</dd>
        </div>
        <div className="text-night-muted">
          <dt className="inline font-semibold text-night-fg">Population working: </dt>
          <dd className="inline">{g.denominator.working}</dd>
        </div>
        <div className="font-mono text-xs text-night-muted">
          <dt className="sr-only">Sum</dt>
          <dd>
            {cellText(g.count)} ÷ {wholeText(g.denominator.population)} × 100,000 ={" "}
            {rateText(g.rate)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function YearCard({ y }: { y: YearRates }) {
  return (
    <article className="min-w-0 rounded-md border border-night-line p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-lg font-semibold">{y.year}</h4>
        <span className={TAG}>
          {y.basis === "nationality"
            ? "Population by nationality"
            : y.basis === "birth"
              ? "Population by country of birth — different group"
              : "No official population"}
        </span>
      </div>
      {y.basis === null ? (
        <div className="mt-3 rounded-md border border-dashed border-night-line p-3 text-sm">
          <p className="font-mono text-xl">No rate</p>
          <p className="mt-1 text-night-muted">{y.missing}</p>
        </div>
      ) : (
        <>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {y.groups.map((g) => (
              <GroupCell key={g.name} g={g} />
            ))}
          </div>
          <p className="mt-3 text-sm text-night-muted">
            Unknown nationality: {cellText(y.unknown)} conviction occasions, in neither group. They
            may include both UK and foreign nationals, so either rate could be higher.
          </p>
          <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm text-night-muted">
            {y.cautions.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          {y.source ? (
            <p className="mt-3">
              <a
                href={y.source.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs text-electric-soft underline"
              >
                Population: {y.source.publisher} — {y.source.label} · {y.source.period} · published{" "}
                {fmtDate(y.source.published)}
                <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
              </a>
            </p>
          ) : null}
        </>
      )}
    </article>
  );
}

const RATE_LIMITS = [
  "UKStats calculation from two official figures — not an official statistic.",
  "Counts conviction occasions, not people: one person convicted twice is counted twice.",
  "Not adjusted for age or sex — no matching breakdown is published.",
  "England and Wales only. No rate for 2023, 2024 or 2025: no official population exists to divide by.",
] as const;

const SUB = "mt-8 text-lg font-semibold tracking-tight";
const BODY = "mt-2 max-w-3xl text-sm text-night-muted";

/** Counts, shares and rates: the rates official figures allow, their working, and what is missing. */
export function PerCapitaSection() {
  return (
    <section aria-labelledby={PER_CAPITA_ID} className="wrap-anywhere">
      <h2
        id={PER_CAPITA_ID}
        className="mt-12 scroll-mt-20 border-b border-night-line pb-2 text-2xl font-semibold tracking-tight"
      >
        {PER_CAPITA_TITLE}
      </h2>

      <div className="mt-4 rounded-md border-2 border-night-line bg-night-panel p-5">
        <p className={TAG}>
          Sexual offence conviction occasions per 100,000 residents · England and Wales
        </p>
        <p className="mt-2 font-mono text-2xl font-semibold sm:text-3xl">{PER_CAPITA_STATUS}</p>
        <ul className="mt-3 grid max-w-3xl list-disc gap-1 pl-5 text-sm">
          {RATE_LIMITS.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="mt-3 max-w-3xl text-sm text-night-muted">
          The Ministry of Justice advises against calculating rates from these figures: it says they
          “should not be used to calculate population-based conviction rates for UK and foreign
          nationals”, because they count occasions rather than people, nationality is unverified,
          population estimates for smaller groups are uncertain, and age and sex differ between
          populations. UKStats shows each rate with its working so you can check it, and shows no
          “times more likely” multiplier and no ranking by rate.
        </p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          <a
            href={PNC_SOURCE.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs text-electric-soft underline"
          >
            Ministry of Justice guidance on these figures
            <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
          </a>
          <span className="font-mono text-xs text-night-muted">
            Sources last checked {fmtDate(PER_CAPITA_CHECKED)}
          </span>
        </p>
      </div>

      <h3 className={SUB}>Rates by year, 2020 to 2025</h3>
      <p className={BODY}>
        Two groups only: conviction occasions recorded with UK nationality, and all other recorded
        nationalities. Each rate shows the count, the population and the sum. Where the Office for
        National Statistics gives a margin of error, the range shows the rate at each end of it.
      </p>
      <div className="mt-3 grid gap-3">
        {allYearRates().map((y) => (
          <YearCard key={y.year} y={y} />
        ))}
      </div>

      <h3 className={SUB}>{`Individual nationalities, ${CENSUS_YEAR} only`}</h3>
      <p className={BODY}>
        Census 2021 counted passports held by usual residents of England and Wales on{" "}
        {fmtDate(CENSUS_PASSPORTS.referenceDate)}. It lists these ten countries separately; others
        are published only as regions, so no rate is shown for them. Listed in the census’s own
        order, not by rate. Counts this small move a lot from year to year, so treat every figure
        here with caution.
      </p>
      <div className="mt-3 overflow-x-auto rounded-md border border-night-line">
        <table className="w-full min-w-[36rem] text-sm">
          <caption className="sr-only">
            Sexual offence conviction occasions per 100,000 passport holders, by recorded
            nationality, England and Wales, {CENSUS_YEAR}
          </caption>
          <thead className="text-left font-mono text-xs uppercase tracking-wider text-night-muted">
            <tr>
              <th scope="col" className="p-3">
                Recorded nationality
              </th>
              <th scope="col" className="p-3 text-right">
                Conviction occasions
              </th>
              <th scope="col" className="p-3 text-right">
                Passport holders
              </th>
              <th scope="col" className="p-3 text-right">
                Per 100,000
              </th>
            </tr>
          </thead>
          <tbody>
            {passportRates().map((r) => (
              <tr key={r.name} className="border-t border-night-line">
                <th scope="row" className="p-3 text-left font-medium">
                  {r.name}
                </th>
                <td className="p-3 text-right font-mono">{cellText(r.count)}</td>
                <td className="p-3 text-right font-mono">{wholeText(r.passportHolders)}</td>
                <td className="p-3 text-right font-mono">{rateText(r.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 grid max-w-3xl list-disc gap-1 pl-5 text-sm text-night-muted">
        <li>A suppressed count gives no rate. UKStats does not work suppressed figures out.</li>
        <li>
          Passports held is a proxy for nationality, not the police record. Anyone holding a UK
          passport as well is counted by the census as UK, and Irish passports come next in its
          order.
        </li>
        <li>
          {wholeText(CENSUS_PASSPORTS.noPassport)} of {wholeText(CENSUS_PASSPORTS.total)} usual
          residents held no passport and are in none of these groups. For that reason no UK rate is
          calculated from passports; see the yearly rates above.
        </li>
        <li>Population is for one day in March 2021; convictions are for the whole of 2021.</li>
      </ul>
      <p className="mt-3">
        <a
          href={CENSUS_PASSPORTS.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-mono text-xs text-electric-soft underline"
        >
          Population: Office for National Statistics — Census 2021, passports held (TS005) ·
          published {fmtDate(CENSUS_PASSPORTS.published)}
          <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
        </a>
      </p>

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
        Each row is one ingredient of a fully defensible rate, with what is still missing.
      </p>
      <div className="mt-3 grid gap-3">
        {INGREDIENTS.map((row) => (
          <article key={row.need} className="min-w-0 rounded-md border border-night-line p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="font-semibold">{row.need}</h4>
              <span className={TAG}>{row.status}</span>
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
                  What is still missing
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
        so none of the rates above is adjusted.
      </p>

      <h3 className={SUB}>The fuller method UKStats will use when the data is published</h3>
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
