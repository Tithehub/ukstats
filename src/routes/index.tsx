import { createFileRoute, redirect } from "@tanstack/react-router";
import { ogImageMeta } from "@/lib/og-card";
import { statsQuery } from "@/components/stream/BroadcastView";
import { BroadcastHome } from "@/components/v2/BroadcastHome";
import { GlobalHome } from "@/components/home/GlobalHome";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { WORLD_INDICATORS } from "@/lib/world";
import { worldQuery } from "@/lib/world.functions";
import { unrestQuery } from "@/lib/unrest.functions";
import { currentBrand } from "@/lib/brand-host";
import { SLOGAN } from "@/lib/brand";

const GT = "Stats Solutions — official statistics from around the world";
const GD = "Live official figures for over 30 countries from Eurostat and national publishers, each with its source, data age and next release. Nothing estimated.";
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

const TITLE = "UKStats — Live UK official statistics, sourced and dated";

/** UK home page: the unchanged live broadcast (same loader and renderer as /globe/broadcast) plus a menu kept outside it. The statistics dashboard that used to be here is at /home; stats.solutions keeps its world home page. */
export const Route = createFileRoute("/")({
  // Globe settings from links shared before the broadcast became the home page.
  validateSearch: (s: Record<string, unknown>): { c?: string | undefined; ind?: string | undefined } => ({
    c: typeof s["c"] === "string" ? s["c"].slice(0, 80) : undefined,
    ind: WORLD_INDICATORS.some((i) => i.slug === s["ind"]) ? String(s["ind"]) : undefined,
  }),
  // Those shared globe links keep working: they open the dashboard, where that globe now lives.
  beforeLoad: ({ search }) => {
    if (currentBrand() === "uk" && (search.c || search.ind)) throw redirect({ to: "/home", search, statusCode: 301 });
  },
  loader: ({ context }) => (currentBrand() === "global" ? null : Promise.all([
    context.queryClient.ensureQueryData(worldQuery()),
    context.queryClient.ensureQueryData(unrestQuery()),
    context.queryClient.ensureQueryData(statsQuery).catch(() => null),
  ])),
  head: () => (currentBrand() === "global" ? GLOBAL_HEAD : {
    meta: [
      { title: TITLE },
      { name: "description", content: "Live UK official statistics in one place: national debt, inflation, crime, immigration, house prices and national alert levels — each with its source, data age and next release date." },
      { name: "theme-color", content: "#051D3F" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: `${SLOGAN}. Every figure timestamped, sourced and embeddable. Nothing estimated.` },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ukstats.co.uk/" },
      ...ogImageMeta("https://ukstats.co.uk", "home", "UK public sector net debt — latest official figure"),
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/" }],
  }),
  errorComponent: PageLoadError,
  notFoundComponent: PageNotFound,
  component: Home,
});

function Home() {
  return currentBrand() === "global" ? <GlobalHome /> : <BroadcastHome />;
}
