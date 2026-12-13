import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getUkStats } from "@/lib/uk-stats.functions";
import type { StatsPayload } from "@/lib/uk-stats";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { V2Shell } from "@/components/v2/V2Shell";
import { V2Dashboard, V2Side } from "@/components/v2/V2Dashboard";

// Same key as the home page, so the figures are read once and shared.
const statsQuery = queryOptions<StatsPayload>({ queryKey: ["uk-stats"], queryFn: () => getUkStats(), staleTime: 5 * 60_000 });

const TITLE = "UKStats V2 — layout proposal (preview)";
const DESC = "Preview of the proposed UKStats live intelligence dashboard, built from the site's existing official figures. Not the live home page.";

export const Route = createFileRoute("/v2")({
  loader: ({ context }) => context.queryClient.ensureQueryData(statsQuery),
  head: () => ({
    meta: [
      { title: TITLE }, { name: "description", content: DESC }, { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: TITLE }, { property: "og:description", content: DESC }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: PageLoadError,
  notFoundComponent: PageNotFound,
  component: V2Preview,
});

function V2Preview() {
  const { data } = useSuspenseQuery(statsQuery);
  return (
    <>
      <p role="note" className="border-b-2 border-ageing bg-night-panel px-3 py-1.5 text-center text-[12.5px] font-semibold text-night-fg">Layout proposal for approval — preview only. The live home page is unchanged.</p>
      <V2Shell side={<V2Side data={data} />}><V2Dashboard data={data} /></V2Shell>
      <SiteFooter fetchedAt={data.fetchedAt} />
    </>
  );
}
