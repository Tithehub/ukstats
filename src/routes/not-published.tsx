import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { UkTopicNav } from "@/components/UkTopicNav";
import { ShareRow } from "@/components/ShareRow";
import { InlineDataError, PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { Button } from "@/components/ui/button";
import { getUkStats } from "@/lib/uk-stats.functions";
import { fmtDate, type StatsPayload } from "@/lib/uk-stats";
import {
  CURATED_GAPS,
  GAPS_CHECKED,
  GAP_LABEL,
  HOW_TO_ASK,
  NOT_PUBLISHED_PATH,
  askRoutes,
  registerGaps,
  requestText,
  type Gap,
  type GapKind,
} from "@/lib/not-published";

const T = "Figures not published — what the public can ask for | UKStats";
const D =
  "UK statistics that official bodies do not publish, suppress or release only in hard-to-read files — with the official source for each and how to ask the responsible body for them.";

const statsQuery = queryOptions<StatsPayload>({
  queryKey: ["uk-stats"],
  queryFn: () => getUkStats(),
  staleTime: 5 * 60_000,
});

export const Route = createFileRoute("/not-published")({
  loader: async ({ context }) => {
    // Never blocks the page: the hand-checked entries show even when the register cannot load.
    await context.queryClient.prefetchQuery(statsQuery);
    return null;
  },
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `https://ukstats.co.uk${NOT_PUBLISHED_PATH}` }],
  }),
  errorComponent: PageLoadError,
  notFoundComponent: PageNotFound,
  component: Page,
});

const SECTIONS: { kind: GapKind; id: string; title: string; intro: string }[] = [
  {
    kind: "not-published",
    id: "not-published",
    title: "Not published",
    intro:
      "The responsible body's own publication says it does not publish, collect or support this figure. These are the figures a request can change.",
  },
  {
    kind: "no-open-data",
    id: "no-open-data",
    title: "Published, but not as open data",
    intro:
      "These figures exist and are public, but only in files or pages that cannot be read reliably by a program, so UKStats shows a link instead of a number. You can ask for an open data file or feed.",
  },
  {
    kind: "not-answering",
    id: "not-answering",
    title: "Publisher not answering today",
    intro:
      "These are normally published. The publisher's feed is not answering right now, so no figure is shown rather than an old or guessed one. They are not being held back.",
  },
];

function CopyRequest({ gap }: { gap: Gap }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const label =
    state === "copied"
      ? "Request wording copied"
      : state === "failed"
        ? "Couldn't copy — select the text instead"
        : "Copy request wording";
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          navigator.clipboard.writeText(requestText(gap)).then(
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

function GapCard({ gap }: { gap: Gap }) {
  const body = askRoutes(gap.holder);
  return (
    <article
      id={gap.id}
      className="min-w-0 scroll-mt-20 rounded-md border border-dashed border-night-line p-4 wrap-anywhere"
    >
      <p className="font-mono text-xs uppercase tracking-wider text-night-muted">
        {gap.topic} · {GAP_LABEL[gap.kind]}
      </p>
      <h3 className="mt-1 text-lg font-semibold">{gap.title}</h3>
      <p className="mt-2 text-sm text-night-muted">{gap.what}</p>
      <a
        href={gap.evidence.url}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-flex items-center gap-1 font-mono text-xs text-electric-soft underline"
      >
        Official source: {gap.evidence.label}
        {gap.evidence.published ? ` · published ${fmtDate(gap.evidence.published)}` : ""}
        <ExternalLink aria-hidden="true" className="size-3" />
      </a>
      {gap.kind === "not-answering" ? null : (
        <div className="mt-3 rounded-md bg-night-panel p-3 text-sm">
          <p>
            <span className="font-semibold">Who to ask:</span> {body.name}
          </p>
          <p className="mt-1">
            <span className="font-semibold">What to ask for:</span> {gap.ask}
          </p>
          <ul className="mt-2 grid gap-1">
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
            <CopyRequest gap={gap} />
          </div>
        </div>
      )}
      {gap.page ? (
        <p className="mt-3 text-sm">
          <Link
            to={gap.page.to}
            {...(gap.page.hash ? { hash: gap.page.hash } : {})}
            className="underline"
          >
            {gap.page.label} →
          </Link>
        </p>
      ) : null}
    </article>
  );
}

function Page() {
  const stats = useQuery(statsQuery);
  const live = stats.data ? registerGaps(stats.data.metrics) : [];
  const curatedIds = new Set(CURATED_GAPS.map((g) => g.id));
  const gaps = [...CURATED_GAPS, ...live.filter((g) => !curatedIds.has(g.id))];
  return (
    <div className="min-h-screen bg-night text-night-fg">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="font-mono text-xs uppercase tracking-wider text-night-muted">
          UK · Transparency · Official sources only
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Figures not published
        </h1>
        <p className="mt-2 max-w-3xl text-night-muted">
          UKStats never fills a gap with an estimate. This page lists the figures an official body
          does not publish, suppresses, or releases only in a form that cannot be read reliably —
          with the official source that says so, who holds the information, and how you can ask for
          it.
        </p>
        <p className="mt-3 text-xs text-night-muted">
          Hand-checked entries last checked {fmtDate(GAPS_CHECKED)}. Register entries update with
          the register. “Not published” describes what the source says; it is not a claim that
          anything has been hidden.
        </p>
        <ShareRow
          className="mt-4"
          path={NOT_PUBLISHED_PATH}
          title="UK figures that are not published — and who to ask for them"
        />
        <div className="mt-6">
          <UkTopicNav />
        </div>

        <section
          aria-labelledby="how"
          className="mt-8 rounded-md border border-night-line bg-night-panel p-4"
        >
          <h2 id="how" className="text-xl font-semibold">
            How to ask for a figure
          </h2>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm">
            <li>
              Find the figure below and copy the request wording. Anyone can ask a public body for
              recorded information under the Freedom of Information Act; it is free, and the body
              normally has 20 working days to answer.{" "}
              <a
                href={HOW_TO_ASK.foi.url}
                target="_blank"
                rel="noreferrer"
                className="text-electric-soft underline"
              >
                {HOW_TO_ASK.foi.label}
              </a>
            </li>
            <li>
              Send it to the body named under “Who to ask”. A body can only release information it
              holds — it does not have to create new statistics, and it may refuse where a figure
              would identify a person.
            </li>
            <li>
              If the concern is that official statistics are missing, unclear or being misused, the
              statistics regulator takes cases from the public.{" "}
              <a
                href={HOW_TO_ASK.osr.url}
                target="_blank"
                rel="noreferrer"
                className="text-electric-soft underline"
              >
                {HOW_TO_ASK.osr.label}
              </a>
            </li>
          </ol>
        </section>

        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-3 font-mono text-xs">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="underline">
              {s.title} ({gaps.filter((g) => g.kind === s.kind).length})
            </a>
          ))}
        </nav>

        {stats.isError ? (
          <div className="mt-6">
            <InlineDataError
              inverse
              message="The live register couldn't load, so only the hand-checked entries are shown."
              pending={stats.isFetching}
              onRetry={() => void stats.refetch()}
            />
          </div>
        ) : null}

        {SECTIONS.map((s) => {
          const list = gaps.filter((g) => g.kind === s.kind);
          return (
            <section key={s.id} aria-labelledby={`${s.id}-h`}>
              <h2
                id={s.id}
                className="mt-12 scroll-mt-20 border-b border-night-line pb-2 text-2xl font-semibold tracking-tight"
              >
                <span id={`${s.id}-h`}>{s.title}</span>
              </h2>
              <p className="mt-3 max-w-3xl text-sm text-night-muted">{s.intro}</p>
              {list.length ? (
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {list.map((g) => (
                    <GapCard key={g.id} gap={g} />
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-night-muted">
                  {stats.isPending ? "Loading the register…" : "Nothing in this group right now."}
                </p>
              )}
            </section>
          );
        })}

        <p className="mt-12 text-sm text-night-muted">
          Know of an official figure that should be listed here?{" "}
          <Link to="/contact" className="underline">
            Tell us
          </Link>{" "}
          with a link to the official source.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
