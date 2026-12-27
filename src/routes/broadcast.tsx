import { createFileRoute } from "@tanstack/react-router";
import { BroadcastHome } from "@/components/v2/BroadcastHome";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { statsQuery } from "@/lib/broadcast-queries";
import { SLOGAN } from "@/lib/brand";
import { unrestQuery } from "@/lib/unrest.functions";
import { parseView, type ViewChoice } from "@/lib/v2-layout";
import { worldQuery } from "@/lib/world.functions";

const SHARE_CARD = "https://ukstats.co.uk/og/ukstats-live.jpg";
const TITLE = "UKStats Live — watch the official statistics broadcast";
const DESCRIPTION =
  "Watch UKStats Live: official UK figures, government warnings, flights, small boats and news reports, each dated and sourced.";

/** Visitor-facing main broadcast. The clean television/OBS output remains at /globe/broadcast. */
export const Route = createFileRoute("/broadcast")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { view?: ViewChoice | undefined; segment?: "energy" | undefined } => ({
    view: parseView(s["view"]),
    segment: s["segment"] === "energy" ? "energy" : undefined,
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(worldQuery()),
      context.queryClient.ensureQueryData(unrestQuery()),
      context.queryClient.ensureQueryData(statsQuery).catch(() => null),
    ]),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "theme-color", content: "#051D3F" },
      { property: "og:title", content: TITLE },
      {
        property: "og:description",
        content: `${SLOGAN}. Every figure timestamped, sourced and embeddable. Nothing estimated.`,
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ukstats.co.uk/broadcast" },
      { property: "og:image", content: SHARE_CARD },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      {
        property: "og:image:alt",
        content: "UKStats Live — Understanding Britain and the World Through Data",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: SHARE_CARD },
      { name: "twitter:site", content: "@ukstatsglobal" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/broadcast" }],
  }),
  errorComponent: PageLoadError,
  notFoundComponent: PageNotFound,
  component: BroadcastPage,
});

function BroadcastPage() {
  const { view } = Route.useSearch();
  return <BroadcastHome view={view} />;
}
