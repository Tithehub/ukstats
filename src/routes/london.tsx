import { createFileRoute, redirect } from "@tanstack/react-router";
import { statsQuery } from "@/lib/broadcast-queries";
import { londonQuery } from "@/lib/london/london.functions";
import { HERO_TEXT } from "@/lib/london/settings";
import { LondonPhotoHome } from "@/components/london/LondonPhotoHome";

// The approved candidate is now the homepage; keep its preview address working.
export const Route = createFileRoute("/london")({
  beforeLoad: () => {
    throw redirect({ to: "/", search: {}, statusCode: 301 });
  },
  // The scene must open even when a publisher or the weather provider is down, so neither failure stops the page.
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(londonQuery).catch(() => null),
      context.queryClient.ensureQueryData(statsQuery).catch(() => null),
    ]);
    return null;
  },
  head: () => ({
    meta: [
      { title: "UKStats — Britain, in numbers." },
      { name: "description", content: HERO_TEXT },
      { property: "og:title", content: "UKStats — Britain, in numbers." },
      { property: "og:description", content: HERO_TEXT },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/" }],
  }),
  component: LondonPage,
});

function LondonPage() {
  return <LondonPhotoHome />;
}
