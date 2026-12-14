import { createFileRoute, redirect } from "@tanstack/react-router";
import { statsQuery } from "@/components/stream/BroadcastView";
import { BroadcastHome } from "@/components/v2/BroadcastHome";
import { GlobalHome } from "@/components/home/GlobalHome";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { WORLD_INDICATORS } from "@/lib/world";
import { worldQuery } from "@/lib/world.functions";
import { unrestQuery } from "@/lib/unrest.functions";
import { currentBrand } from "@/lib/brand-host";
import { CONTACT_EMAIL, SLOGAN, YOUTUBE_CHANNEL_URL } from "@/lib/brand";
import { parseView, type ViewChoice } from "@/lib/v2-layout";

const GT = "Stats Solutions — official statistics from around the world";
const GD =
  "Live official figures for over 30 countries from Eurostat and national publishers, each with its source, data age and next release. Nothing estimated.";
const GLOBAL_HEAD = {
  meta: [
    { title: GT },
    { name: "description", content: GD },
    { property: "og:title", content: GT },
    { property: "og:description", content: GD },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "Stats Solutions" },
    { property: "og:url", content: "https://stats.solutions/" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
  links: [{ rel: "canonical", href: "https://stats.solutions/" }],
};

const SHARE_CARD = "https://ukstats.co.uk/og/ukstats-live.jpg";
const TITLE = "UKStats — Live UK official statistics, sourced and dated";

/** UK home page: the unchanged live broadcast (same loader and renderer as /globe/broadcast) plus a menu kept outside it. The statistics dashboard that used to be here is at /home; stats.solutions keeps its world home page. */
export const Route = createFileRoute("/")({
  // Globe settings from links shared before the broadcast became the home page.
  validateSearch: (
    s: Record<string, unknown>,
  ): {
    c?: string | undefined;
    ind?: string | undefined;
    view?: ViewChoice | undefined;
    segment?: "energy" | undefined;
  } => ({
    // Preview of a segment that is not in the running order yet.
    segment: s["segment"] === "energy" ? "energy" : undefined,
    // A screen's own choice of frame (upright signage, a tablet on a stand); absent means decide from the window.
    view: parseView(s["view"]),
    c: typeof s["c"] === "string" ? s["c"].slice(0, 80) : undefined,
    ind: WORLD_INDICATORS.some((i) => i.slug === s["ind"]) ? String(s["ind"]) : undefined,
  }),
  // Those shared globe links keep working: they open the dashboard, where that globe now lives.
  beforeLoad: ({ search }) => {
    if (currentBrand() === "uk" && (search.c || search.ind))
      throw redirect({ to: "/home", search, statusCode: 301 });
  },
  loader: ({ context }) =>
    currentBrand() === "global"
      ? null
      : Promise.all([
          context.queryClient.ensureQueryData(worldQuery()),
          context.queryClient.ensureQueryData(unrestQuery()),
          context.queryClient.ensureQueryData(statsQuery).catch(() => null),
        ]),
  head: () =>
    currentBrand() === "global"
      ? GLOBAL_HEAD
      : {
          meta: [
            { title: TITLE },
            {
              name: "description",
              content:
                "Live UK official statistics in one place: national debt, inflation, crime, immigration, house prices and national alert levels — each with its source, data age and next release date.",
            },
            { name: "theme-color", content: "#051D3F" },
            { property: "og:title", content: TITLE },
            {
              property: "og:description",
              content: `${SLOGAN}. Every figure timestamped, sourced and embeddable. Nothing estimated.`,
            },
            { property: "og:type", content: "website" },
            { property: "og:url", content: "https://ukstats.co.uk/" },
            // The branded UKStats card; individual figures keep their own cards on their own pages.
            { property: "og:image", content: SHARE_CARD },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            {
              property: "og:image:alt",
              content: "UKStats Live — Understanding Britain and the World Through Data",
            },
            { name: "twitter:image", content: SHARE_CARD },
            { name: "twitter:card", content: "summary_large_image" },
            { name: "twitter:site", content: "@ukstatsglobal" },
          ],
          links: [{ rel: "canonical", href: "https://ukstats.co.uk/" }],
          // Who publishes the site and what it is, for search engines; says nothing the page does not.
          scripts: [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@graph": [
                  {
                    "@type": "Organization",
                    "@id": "https://ukstats.co.uk/#org",
                    name: "UKStats",
                    url: "https://ukstats.co.uk/",
                    logo: "https://ukstats.co.uk/og/ukstats-live.jpg",
                    email: CONTACT_EMAIL,
                    sameAs: [YOUTUBE_CHANNEL_URL, "https://x.com/ukstatsglobal"],
                  },
                  {
                    "@type": "WebSite",
                    "@id": "https://ukstats.co.uk/#site",
                    name: "UKStats",
                    url: "https://ukstats.co.uk/",
                    description: SLOGAN,
                    publisher: { "@id": "https://ukstats.co.uk/#org" },
                    inLanguage: "en-GB",
                  },
                ],
              }),
            },
          ],
        },
  errorComponent: PageLoadError,
  notFoundComponent: PageNotFound,
  component: Home,
});

function Home() {
  const { view } = Route.useSearch();
  return currentBrand() === "global" ? <GlobalHome /> : <BroadcastHome view={view} />;
}
