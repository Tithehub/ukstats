import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SectionBroadcast } from "@/components/live/SectionBroadcast";
import { sectionBroadcastQuery } from "@/lib/broadcast-queries";
import { liveSection } from "@/lib/live/sections";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";

export const Route = createFileRoute("/live/$section_/broadcast")({
  loader: async ({ context, params }) => {
    if (!liveSection(params.section)) throw notFound();
    await context.queryClient.ensureQueryData(sectionBroadcastQuery);
  },
  head: ({ params }) => {
    const s = liveSection(params.section);
    const title = `${s?.name ?? "Section"} broadcast | UKStats LIVE`;
    const description = `Full-screen UKStats broadcast of ${s?.name.toLowerCase() ?? "official"} figures with sources and publication dates. A continuous presentation, not a claim of real-time statistics.`;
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
  component: BroadcastPage,
});
function BroadcastPage() {
  const { section } = Route.useParams();
  const { data, isError } = useSuspenseQuery(sectionBroadcastQuery);
  const s = liveSection(section);
  return s ? (
    <SectionBroadcast section={s} payload={data} refreshFailed={isError} mode="clean" />
  ) : (
    <PageNotFound />
  );
}
