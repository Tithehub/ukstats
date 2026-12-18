import { createFileRoute, redirect } from "@tanstack/react-router";
import { GlobalHome } from "@/components/home/GlobalHome";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { LondonPhotoHome } from "@/components/london/LondonPhotoHome";
import { statsQuery } from "@/lib/broadcast-queries";
import { CONTACT_EMAIL, SLOGAN, YOUTUBE_CHANNEL_URL } from "@/lib/brand";
import { currentBrand } from "@/lib/brand-host";
import { londonQuery } from "@/lib/london/london.functions";
import { HERO_TEXT } from "@/lib/london/settings";
import { parseView, type ViewChoice } from "@/lib/v2-layout";
import { WORLD_INDICATORS } from "@/lib/world";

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
const TITLE = "UKStats — Britain, in numbers.";

/** UK home page: the approved interactive 360° Westminster photograph and sourced national briefing. The visitor broadcast is at /broadcast, the statistics dashboard at /home, and stats.solutions keeps its world home page. */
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
    if (currentBrand() !== "uk") return;
    if (search.c || search.ind) throw redirect({ to: "/home", search, statusCode: 301 });
    // Saved broadcast-shape and Energy-preview links keep working after the broadcast moves.
    if (search.view || search.segment)
      throw redirect({
        to: "/broadcast",
        search: { view: search.view, segment: search.segment },
        statusCode: 301,
      });
  },
  loader: ({ context }) =>
    currentBrand() === "global"
      ? null
      : Promise.all([
          context.queryClient.ensureQueryData(londonQuery).catch(() => null),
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
              content: HERO_TEXT,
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
  return currentBrand() === "global" ? <GlobalHome /> : <LondonPhotoHome />;
}
