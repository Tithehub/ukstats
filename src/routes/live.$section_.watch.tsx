import { SponsorMeter } from "@/components/sponsor/SponsorMeter";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SectionBroadcast } from "@/components/live/SectionBroadcast";
import { sectionBroadcastQuery } from "@/lib/broadcast-queries";
import { liveSection } from "@/lib/live/sections";
import { parseView, type ViewChoice } from "@/lib/v2-layout";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";

/** Interactive viewing of a section broadcast for website visitors. The clean television/OBS output stays at /live/<section>/broadcast. */
export const Route = createFileRoute("/live/$section_/watch")({
  validateSearch: (search: Record<string, unknown>): { view?: ViewChoice } => {
    const view = parseView(search["view"]);
    return view ? { view } : {};
  },
  loader: async ({ context, params }) => {
    if (!liveSection(params.section)) throw notFound();
    await context.queryClient.ensureQueryData(sectionBroadcastQuery);
  },
  head: ({ params }) => {
    const s = liveSection(params.section);
    const title = `Watch ${s?.name ?? "Section"} LIVE | UKStats`;
    const description = `Watch the UKStats ${s?.name.toLowerCase() ?? "official"} broadcast: published official figures with sources and dates. Pause, choose a figure or switch channel. A continuous presentation, not real-time statistics.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "robots", content: "noindex, follow" },
      ],
      links: [{ rel: "canonical", href: `https://ukstats.co.uk/live/${params.section}` }],
    };
  },
  errorComponent: PageLoadError,
  notFoundComponent: PageNotFound,
  component: WatchPage,
});
function WatchPage() {
  const { section } = Route.useParams();
  const { view } = Route.useSearch();
  const { data, isError } = useSuspenseQuery(sectionBroadcastQuery);
  const s = liveSection(section);
  return s ? (
    <>
      <SectionBroadcast
        section={s}
        payload={data}
        refreshFailed={isError}
        mode="interactive"
        view={view}
      />
      <SponsorMeter placement="section-broadcast" />
    </>
  ) : (
    <PageNotFound />
  );
}
