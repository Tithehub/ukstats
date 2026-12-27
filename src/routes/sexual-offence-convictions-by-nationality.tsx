import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, FileSearch, Search, X } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { UkTopicNav } from "@/components/UkTopicNav";
import { ShareRow } from "@/components/ShareRow";
import { InlineDataError, PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PncTrendChart, type TrendSeries } from "@/components/crime/PncTrendChart";
import { fmtDate } from "@/lib/uk-stats";
import { ogImageMeta } from "@/lib/og-card";
import { downloadCsv } from "@/lib/download";
import { NOT_PUBLISHED_PATH } from "@/lib/not-published";
import { PNC_YEARS } from "@/lib/pnc-nationality.data";
import {
  LATEST_YEAR,
  OTHER_RECORDED,
  PNC_COVERAGE,
  PNC_DETAIL_URL,
  PNC_LIMITS,
  PNC_PATH,
  PNC_PUBLISHED,
  PNC_SOURCE,
  UK,
  UNKNOWN,
  cellFor,
  cellText,
  change,
  changeText,
  detailCell,
  detailCsv,
  detailText,
  groupCsv,
  isNationality,
  pctText,
  rowsFor,
  shareOf,
  totalFor,
  type PncDetail,
} from "@/lib/pnc-nationality";

const T =
  "Sexual offence convictions by recorded nationality, England and Wales 2020–2025 | UKStats";
const D =
  "Ministry of Justice figures on sexual offence conviction occasions by police-recorded nationality in England and Wales, 2020 to 2025 — every count as published, with its limits beside it.";
const MAX_COMPARE = 4;
const SEP = "|";

interface PageSearch {
  year?: number;
  n?: string;
  q?: string;
  who?: string;
}

export const Route = createFileRoute("/sexual-offence-convictions-by-nationality")({
  validateSearch: (s: Record<string, unknown>): PageSearch => {
    const out: PageSearch = {};
    const year = Number(s["year"]);
    if (PNC_YEARS.some((y) => y === year)) out.year = year;
    if (typeof s["n"] === "string" && s["n"]) out.n = s["n"];
    if (typeof s["q"] === "string" && s["q"]) out.q = s["q"];
    if (typeof s["who"] === "string" && s["who"]) out.who = s["who"];
    return out;
  },
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `https://ukstats.co.uk${PNC_PATH}` },
      ...ogImageMeta(
        "https://ukstats.co.uk",
        "sexual-offence-convictions-by-nationality",
        "Sexual offence conviction occasions, England and Wales — Ministry of Justice",
      ),
    ],
    links: [{ rel: "canonical", href: `https://ukstats.co.uk${PNC_PATH}` }],
  }),
  errorComponent: PageLoadError,
  notFoundComponent: PageNotFound,
  component: Page,
});

function H({ id, children }: { id: string; children: string }) {
  return (
    <h2
      id={id}
      className="mt-12 scroll-mt-20 border-b border-night-line pb-2 text-2xl font-semibold tracking-tight"
    >
      {children}
    </h2>
  );
}

function SourceLine() {
  return (
    <p className="mt-2 font-mono text-xs text-night-muted">
      Source:{" "}
      <a
        href={PNC_SOURCE.url}
        target="_blank"
        rel="noreferrer"
        className="text-electric-soft underline"
      >
        {PNC_SOURCE.publisher} — {PNC_SOURCE.title}
      </a>{" "}
      · published {fmtDate(PNC_PUBLISHED)} · {PNC_COVERAGE} · next release: none announced
    </p>
  );
}

function Headline({
  label,
  name,
  year,
  caveat,
  derived,
}: {
  label: string;
  name: string | null;
  year: number;
  caveat: string;
  derived?: string;
}) {
  const now = name === null ? totalFor(year) : cellFor(name, year);
  const before = name === null ? totalFor(year - 1) : cellFor(name, year - 1);
  const c = change(now, before);
  const share = name === null ? null : shareOf(now, year);
  return (
    <article className="flex flex-col rounded-md border border-night-line bg-night-panel p-4">
      <h3 className="text-sm text-night-muted">{label}</h3>
      <p className="mt-1 font-mono text-3xl tabular-nums">{cellText(now)}</p>
      <p className="mt-1 font-mono text-xs text-night-muted">
        {year} · {PNC_COVERAGE} · conviction occasions
        {share === null ? "" : ` · ${pctText(share)} of total`}
      </p>
      <p className="mt-1 font-mono text-xs">
        {c ? `${changeText(c)} vs ${year - 1}` : `No comparison with ${year - 1} published`}
      </p>
      <p className="mt-2 text-xs text-night-muted">{caveat}</p>
      {derived ? (
        <p className="mt-1 text-xs text-ageing">Calculated by UKStats: {derived}</p>
      ) : null}
    </article>
  );
}

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const year = search.year ?? LATEST_YEAR;
  const picked = (search.n ?? "")
    .split(SEP)
    .filter((n) => isNationality(n))
    .slice(0, MAX_COMPARE);
  const who = search.who && isNationality(search.who) ? search.who : null;
  const q = search.q ?? "";
  const rows = rowsFor(year, q);

  const setPicked = (next: string[]) =>
    void navigate({
      to: ".",
      search: (prev) => {
        const { n: _n, ...rest } = prev;
        return next.length ? { ...rest, n: next.join(SEP) } : rest;
      },
      replace: true,
      resetScroll: false,
    });
  const toggle = (name: string) =>
    setPicked(
      picked.includes(name)
        ? picked.filter((p) => p !== name)
        : [...picked, name].slice(0, MAX_COMPARE),
    );

  const detail = useQuery<PncDetail>({
    queryKey: ["pnc-sexual-offence-types"],
    queryFn: async () => {
      const res = await fetch(PNC_DETAIL_URL);
      if (!res.ok) throw new Error(`Offence tables returned ${res.status}`);
      return (await res.json()) as PncDetail;
    },
    staleTime: Infinity,
  });

  const cellsOf = (name: string | null) =>
    PNC_YEARS.map((y) => (name === null ? totalFor(y) : cellFor(name, y)));
  const series: TrendSeries[] = picked.length
    ? picked.map((name) => ({ name, cells: cellsOf(name) }))
    : [
        { name: "Total", cells: cellsOf(null) },
        { name: "Recorded UK nationality", cells: cellsOf(UK) },
        { name: OTHER_RECORDED, cells: cellsOf(OTHER_RECORDED) },
        { name: "Nationality unknown", cells: cellsOf(UNKNOWN) },
      ];
  const compareRows = picked.length ? picked : [UK, OTHER_RECORDED, UNKNOWN];

  return (
    <div className="min-h-screen bg-night text-night-fg">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <p className="font-mono text-xs uppercase tracking-wider text-night-muted">
          Crime and justice · {PNC_COVERAGE} only · Official source only
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Sexual Offence Convictions by Recorded Nationality
        </h1>
        <p className="mt-2 max-w-3xl text-night-muted">
          Conviction occasions on the Police National Computer, 2020 to 2025, as published by the
          Ministry of Justice on {fmtDate(PNC_PUBLISHED)}. These figures cover {PNC_COVERAGE} — they
          are not UK-wide — and count conviction occasions, not people.
        </p>
        <SourceLine />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild size="sm">
            <a href="#numbers">
              <FileSearch />
              Show me the numbers
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={PNC_SOURCE.tables} target="_blank" rel="noreferrer">
              Official data tables (ODS)
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={PNC_SOURCE.factSheet} target="_blank" rel="noreferrer">
              Government fact sheet
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to={NOT_PUBLISHED_PATH}>What is not published</Link>
          </Button>
        </div>
        <ShareRow
          className="mt-4"
          path={PNC_PATH}
          title="Sexual offence convictions by recorded nationality — England and Wales, official figures"
          sourceUrl={PNC_SOURCE.url}
          sourceLabel="Ministry of Justice release"
        />
        <div className="mt-6">
          <UkTopicNav />
        </div>

        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-3 font-mono text-xs">
          {[
            ["headline", "Headline figures"],
            ["trend", "2020 to 2025"],
            ["numbers", "Every nationality"],
            ["offences", "Offence types"],
            ["rates", "Per-head rates"],
            ["method", "Method and sources"],
          ].map(([id, l]) => (
            <a key={id} href={`#${id}`} className="underline">
              {l}
            </a>
          ))}
        </nav>

        <H id="headline">{`Headline figures, ${year}`}</H>
        <YearPicker year={year} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Headline
            label="Total sexual offence conviction occasions"
            name={null}
            year={year}
            caveat="Occasions, not people: one person convicted twice is counted twice."
          />
          <Headline
            label="Recorded UK nationality"
            name={UK}
            year={year}
            caveat="Nationality is recorded by police and is not independently verified."
          />
          <Headline
            label={OTHER_RECORDED}
            name={OTHER_RECORDED}
            year={year}
            caveat="Some people recorded with a foreign nationality may also be British. Only the first recorded nationality is used."
            derived="total minus the United Kingdom and Unknown rows."
          />
          <Headline
            label="Nationality unknown"
            name={UNKNOWN}
            year={year}
            caveat="Not foreign: the Ministry of Justice says this group may include both UK and foreign nationals."
          />
        </div>
        <aside
          aria-label="How to read these figures"
          className="mt-4 rounded-md border border-ageing/50 bg-night-panel p-4 text-sm"
        >
          <h3 className="font-semibold">Read these figures with their limits</h3>
          <ul className="mt-2 grid gap-1.5 text-night-muted sm:grid-cols-2">
            {PNC_LIMITS.map((l) => (
              <li key={l} className="pl-3 -indent-3">
                · {l}
              </li>
            ))}
          </ul>
        </aside>

        <H id="trend">Conviction occasions, 2020 to 2025</H>
        <p className="mt-3 max-w-3xl text-sm text-night-muted">
          {picked.length
            ? "Showing the nationalities you selected. Counts only — a higher count does not mean a higher rate."
            : "Showing the published total and its three parts. Select up to four nationalities in the table below to compare them."}{" "}
          The Ministry of Justice notes that figures from 2020 were affected by the pandemic and
          court backlog, and 2022 by Criminal Bar Association industrial action.
        </p>
        {picked.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {picked.map((p) => (
              <li key={p}>
                <Button variant="outline" size="sm" onClick={() => toggle(p)}>
                  {p}
                  <X aria-hidden="true" />
                  <span className="sr-only">Remove from comparison</span>
                </Button>
              </li>
            ))}
            <li>
              <Button variant="ghost" size="sm" onClick={() => setPicked([])}>
                Clear comparison
              </Button>
            </li>
          </ul>
        ) : null}
        <div className="mt-4">
          <PncTrendChart
            series={series}
            label={`Sexual offence conviction occasions by year, ${PNC_COVERAGE}, 2020 to 2025: ${series.map((s) => s.name).join(", ")}. The same figures are in the table below.`}
          />
        </div>
        <div className="relative mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">
              Conviction occasions and share of each year's total, side by side
            </caption>
            <thead className="font-mono text-xs text-night-muted">
              <tr className="border-b border-night-line">
                <th scope="col" className="py-2 pr-3">
                  Recorded nationality
                </th>
                {PNC_YEARS.map((y) => (
                  <th key={y} scope="col" className="py-2 pr-3 text-right">
                    {y}
                  </th>
                ))}
                <th scope="col" className="py-2 text-right">
                  {LATEST_YEAR} vs {LATEST_YEAR - 1}
                </th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((name) => (
                <tr key={name} className="border-b border-night-line/60 align-top">
                  <th scope="row" className="py-2 pr-3 font-medium">
                    {name}
                  </th>
                  {PNC_YEARS.map((y) => {
                    const c = cellFor(name, y);
                    return (
                      <td key={y} className="py-2 pr-3 text-right font-mono tabular-nums">
                        <span className={typeof c === "number" ? "" : "text-night-muted"}>
                          {cellText(c)}
                        </span>
                        <span className="block text-xs text-night-muted">
                          {pctText(shareOf(c, y))}
                        </span>
                      </td>
                    );
                  })}
                  <td className="py-2 text-right font-mono tabular-nums">
                    {changeText(change(cellFor(name, LATEST_YEAR), cellFor(name, LATEST_YEAR - 1)))}
                  </td>
                </tr>
              ))}
              <tr className="align-top">
                <th scope="row" className="py-2 pr-3 font-medium">
                  Total conviction occasions
                </th>
                {PNC_YEARS.map((y) => (
                  <td key={y} className="py-2 pr-3 text-right font-mono tabular-nums">
                    {cellText(totalFor(y))}
                  </td>
                ))}
                <td className="py-2 text-right font-mono tabular-nums">
                  {changeText(change(totalFor(LATEST_YEAR), totalFor(LATEST_YEAR - 1)))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-night-muted">
          Second line in each cell: share of that year's total conviction occasions. “Suppressed”
          and “Not listed” are never treated as zero.
        </p>

        <H id="numbers">{`Every recorded nationality, ${year}`}</H>
        <YearPicker year={year} />
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">
            <span className="text-night-muted">Search nationalities</span>
            <span className="relative block">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-night-muted"
              />
              <Input
                type="search"
                value={q}
                placeholder="e.g. Poland"
                className="w-64 pl-8"
                onChange={(e) =>
                  void navigate({
                    to: ".",
                    search: (prev) => {
                      const { q: _q, ...rest } = prev;
                      return e.target.value ? { ...rest, q: e.target.value } : rest;
                    },
                    replace: true,
                    resetScroll: false,
                  })
                }
              />
            </span>
          </label>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadCsv(
                groupCsv(),
                "ukstats-sexual-offence-convictions-by-nationality-2020-2025.csv",
              )
            }
          >
            <Download />
            Download all years (CSV)
          </Button>
        </div>
        <p className="mt-2 text-xs text-night-muted" role="status">
          {rows.length} of {rowsFor(year).length} listed nationalities shown · {picked.length}/
          {MAX_COMPARE} selected to compare · {PNC_SOURCE.licence}
        </p>
        <div className="relative mt-3 max-h-[640px] overflow-auto rounded-md border border-night-line">
          <table className="w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">
              Sexual offence conviction occasions by recorded nationality, {year}, {PNC_COVERAGE}
            </caption>
            <thead className="sticky top-0 bg-night-panel font-mono text-xs text-night-muted">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Recorded nationality
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Conviction occasions
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Share of total
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Change vs {year - 1}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Compare
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const on = picked.includes(r.name);
                return (
                  <tr key={r.name} className="border-t border-night-line/60">
                    <th scope="row" className="px-3 py-2 font-medium">
                      {r.name}
                    </th>
                    <td
                      className={`px-3 py-2 text-right font-mono tabular-nums ${typeof r.cell === "number" ? "" : "text-night-muted"}`}
                    >
                      {cellText(r.cell)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {pctText(r.share)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {changeText(r.change)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        variant={on ? "default" : "outline"}
                        size="sm"
                        aria-pressed={on}
                        disabled={!on && picked.length >= MAX_COMPARE}
                        onClick={() => toggle(r.name)}
                      >
                        {on ? "Selected" : "Compare"}
                        <span className="sr-only"> {r.name}</span>
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-night-muted">
                    No listed nationality matches “{q}” for {year}.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-night-muted">
          “Suppressed” means the Ministry of Justice withheld a count above 0 and below 10. “Other”
          is the Ministry's own group for historical, territorial and non-standard categories. Small
          counts move a lot from year to year; treat changes in them with caution.
        </p>
        <SourceLine />

        <H id="offences">Offence types</H>
        <p className="mt-3 max-w-3xl text-sm text-night-muted">
          The Ministry of Justice's tables 1C to 6C split sexual offences by offence type. Only the
          primary offence on each sentencing occasion is counted. Choose the total or one of your
          selected nationalities.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[null, ...Array.from(new Set([UK, ...picked]))].map((name) => (
            <Button
              key={name ?? "total"}
              asChild
              size="sm"
              variant={who === name ? "default" : "outline"}
            >
              <Link
                to="."
                from={Route.fullPath}
                search={(prev) => {
                  const { who: _w, ...rest } = prev;
                  return name ? { ...rest, who: name } : rest;
                }}
                resetScroll={false}
                replace
                aria-current={who === name ? "true" : undefined}
              >
                {name ?? "All nationalities (total)"}
              </Link>
            </Button>
          ))}
        </div>
        <div className="mt-4">
          {detail.isPending ? (
            <p role="status" className="text-sm text-night-muted">
              Loading the offence tables…
            </p>
          ) : detail.isError ? (
            <InlineDataError
              inverse
              message="The offence-type tables couldn't load. The figures above are unaffected."
              pending={detail.isFetching}
              onRetry={() => void detail.refetch()}
            />
          ) : (
            <OffenceTable detail={detail.data} who={who} />
          )}
        </div>

        <H id="rates">Per-head rates: not published</H>
        <div className="mt-4 rounded-md border border-dashed border-night-line p-4 text-sm">
          <p className="font-mono text-xl">Not published</p>
          <p className="mt-2 max-w-3xl text-night-muted">
            UKStats shows no rate per head of population, no “times more likely” multiplier and no
            ranking of nationalities by rate. The Ministry of Justice states that these figures
            “should not … be used to calculate population-based conviction rates for UK and foreign
            nationals”: they count occasions rather than people, nationality is unverified,
            population estimates for small groups are uncertain, and age and sex differ between
            populations.
          </p>
          <p className="mt-2 max-w-3xl text-night-muted">
            A rate will only be added here if an official dataset is published in which the
            convictions and the population cover exactly the same group, measured the same way
            (nationality with nationality — never country of birth, ethnicity or immigration
            status), and the method has been independently checked.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link to={NOT_PUBLISHED_PATH}>See what is not published and who to ask</Link>
          </Button>
        </div>

        <H id="method">Method and sources</H>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {[
            ["Publisher", PNC_SOURCE.publisher],
            ["Release", `${PNC_SOURCE.title} (ad hoc), published ${fmtDate(PNC_PUBLISHED)}`],
            ["Coverage", `${PNC_COVERAGE}. Not Scotland or Northern Ireland.`],
            [
              "Measure",
              "Conviction (sentencing) occasions on the Police National Computer; primary offence only.",
            ],
            [
              "Tables used",
              "1A to 6A (sexual offences column) and 1C to 6C (sexual offence types).",
            ],
            ["Next release", "None announced — this is a one-off publication."],
            [
              "UKStats calculations",
              "Share = a published count ÷ that year's published total. Change = one published count minus the previous year's. “All other recorded nationalities” = total − United Kingdom − Unknown. Nothing is calculated from a suppressed or unlisted cell.",
            ],
            [
              "Checks",
              "Copied cell for cell from the official workbook by a script; listed rows never exceed the published totals; no duplicate nationalities; one blank cell in table 4C is shown as “Blank in source”.",
            ],
          ].map(([k, v]) => (
            <div key={k} className="rounded-md border border-night-line p-3">
              <dt className="font-mono text-xs uppercase tracking-wider text-night-muted">{k}</dt>
              <dd className="mt-1">{v}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-4 grid gap-1 text-sm">
          {[
            [PNC_SOURCE.url, "Ministry of Justice — release page"],
            [PNC_SOURCE.tables, "Ministry of Justice — data tables (ODS)"],
            [
              PNC_SOURCE.factSheet,
              "Ministry of Justice — Conviction data by nationality: fact sheet",
            ],
            [PNC_SOURCE.licenceUrl, `${PNC_SOURCE.licence} — contains public sector information`],
          ].map(([url, label]) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-electric-soft underline"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}

function YearPicker({ year }: { year: number }) {
  return (
    <nav aria-label="Year" className="mt-4 flex flex-wrap gap-2">
      {PNC_YEARS.map((y) => (
        <Button key={y} asChild size="sm" variant={y === year ? "default" : "outline"}>
          <Link
            to="."
            from={Route.fullPath}
            search={(prev) => ({ ...prev, year: y })}
            resetScroll={false}
            replace
            aria-current={y === year ? "true" : undefined}
          >
            {y}
          </Link>
        </Button>
      ))}
    </nav>
  );
}

function OffenceTable({ detail, who }: { detail: PncDetail; who: string | null }) {
  const label = who ?? "All nationalities (total)";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold">{label}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            downloadCsv(
              detailCsv(detail, who),
              `ukstats-sexual-offence-types-${(who ?? "total").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-2020-2025.csv`,
            )
          }
        >
          <Download />
          Download this table (CSV)
        </Button>
      </div>
      <div className="relative mt-3 max-h-[640px] overflow-auto rounded-md border border-night-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">
            Sexual offence conviction occasions by offence type, {label}, {PNC_COVERAGE}
          </caption>
          <thead className="sticky top-0 bg-night-panel font-mono text-xs text-night-muted">
            <tr>
              <th scope="col" className="px-3 py-2">
                Offence type (Home Office code)
              </th>
              {PNC_YEARS.map((y) => (
                <th key={y} scope="col" className="px-3 py-2 text-right">
                  {y}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {detail.offences.map((o, i) => (
              <tr key={o} className="border-t border-night-line/60">
                <th scope="row" className="px-3 py-2 font-normal">
                  {o}
                </th>
                {PNC_YEARS.map((y) => {
                  const c = detailCell(detail, y, who, i);
                  return (
                    <td
                      key={y}
                      className={`px-3 py-2 text-right font-mono tabular-nums ${typeof c === "number" ? "" : "text-xs text-night-muted"}`}
                    >
                      {detailText(c)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-night-muted">
        “Not listed” means the offence type or nationality does not appear in that year's table.
        Because of suppression, offence types may not add up to the group figure.
      </p>
      <SourceLine />
    </>
  );
}
