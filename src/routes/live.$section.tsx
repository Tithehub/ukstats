import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { getUkStats } from "@/lib/uk-stats.functions";
import type { StatsPayload } from "@/lib/uk-stats";
import { MetricCard } from "@/components/MetricCard";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { LIVE_SECTIONS, liveSection, sectionMetrics } from "@/lib/live/sections";
import type { V2NavItem } from "@/lib/v2-nav";

const statsQuery = queryOptions<StatsPayload>({
  queryKey: ["uk-stats"],
  queryFn: () => getUkStats(),
  staleTime: 5 * 60_000,
});

export const Route = createFileRoute("/live/$section")({
  loader: async ({ context, params }) => {
    if (!liveSection(params.section)) throw notFound();
    await context.queryClient.ensureQueryData(statsQuery);
    return { section: params.section };
  },
  head: ({ params }) => {
    const s = liveSection(params.section);
    if (!s) return { meta: [{ title: "UKStats LIVE" }, { name: "robots", content: "noindex" }] };
    const title = `${s.name} LIVE — official UK ${s.name.toLowerCase()} figures | UKStats`;
    const url = `https://ukstats.co.uk/live/${s.id}`;
    return {
      meta: [
        { title },
        {
          name: "description",
          content: `${s.summary} Every figure with its official source, reference period and next release.`,
        },
        { property: "og:title", content: title },
        { property: "og:description", content: s.summary },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { property: "og:image", content: "https://ukstats.co.uk/og/ukstats-live.jpg" },
        { name: "twitter:image", content: "https://ukstats.co.uk/og/ukstats-live.jpg" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  errorComponent: PageLoadError,
  notFoundComponent: PageNotFound,
  component: SectionPage,
});

const linkCls =
  "inline-flex min-h-11 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium hover:bg-accent";
function DeepLink({ item }: { item: V2NavItem }) {
  const body = (
    <>
      {item.label}
      <ArrowRight aria-hidden="true" className="size-4" />
    </>
  );
  if (item.category)
    return (
      <Link to="/register" search={{ category: item.category, q: undefined }} className={linkCls}>
        {body}
      </Link>
    );
  if (item.metricId)
    return (
      <Link to="/history/$metricId" params={{ metricId: item.metricId }} className={linkCls}>
        {body}
      </Link>
    );
  return (
    <Link to={item.to} className={linkCls}>
      {body}
    </Link>
  );
}

function SectionPage() {
  const { section: id } = Route.useParams();
  const { data } = useSuspenseQuery(statsQuery);
  const s = liveSection(id);
  if (!s) return <PageNotFound />;
  const cards = sectionMetrics(s, data.metrics);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <Link to="/live" className="underline">
            UKStats LIVE
          </Link>{" "}
          · {s.name}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-balance sm:text-4xl">{s.name} LIVE</h1>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed">{s.summary}</p>
        <p className="mt-3 max-w-3xl rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm leading-relaxed">
          {s.kind}
        </p>

        <Link
          to="/live/$section/watch"
          params={{ section: s.id }}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground"
        >
          Watch full-screen broadcast <ArrowRight aria-hidden className="size-4" />
        </Link>

        {cards.length ? (
          <section
            aria-label={`${s.name} figures`}
            className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {cards.map((m) => (
              <MetricCard key={m.id} metric={m} origin={origin} checkedAt={data.fetchedAt} />
            ))}
          </section>
        ) : (
          <p role="status" className="mt-8 rounded-lg border border-border p-5">
            No figures for this section are available from the official publishers right now.
            Nothing is shown in their place.
          </p>
        )}

        <section aria-labelledby="deeper-h" className="mt-10">
          <h2 id="deeper-h" className="text-xl font-semibold">
            Go deeper
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {s.links.map((l) => (
              <li key={l.label}>
                <DeepLink item={l} />
              </li>
            ))}
          </ul>
        </section>

        <nav aria-label="Other LIVE sections" className="mt-10 border-t border-border pt-6">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li>
              <Link to="/live/energy" className="inline-flex min-h-9 items-center underline">
                Energy
              </Link>
            </li>
            {LIVE_SECTIONS.filter((x) => x.id !== s.id).map((x) => (
              <li key={x.id}>
                <Link
                  to="/live/$section"
                  params={{ section: x.id }}
                  className="inline-flex min-h-9 items-center underline"
                >
                  {x.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
      <SiteFooter />
    </div>
  );
}
