import { createFileRoute } from "@tanstack/react-router";
import { statsQuery } from "@/lib/broadcast-queries";
import { londonQuery } from "@/lib/london/london.functions";
import { HERO_TEXT } from "@/lib/london/settings";
import { QUALITIES, type Quality } from "@/lib/london/quality";
import { LondonHome, type LondonSearch } from "@/components/london/LondonHome";

// Homepage candidate, kept private: not linked from the site, not in the sitemap and marked noindex until the owner approves it.
export const Route = createFileRoute("/london")({
  validateSearch: (s: Record<string, unknown>): LondonSearch => {
    const out: LondonSearch = {};
    if (typeof s["view"] === "string") out.view = s["view"].slice(0, 24);
    if (QUALITIES.includes(s["quality"] as Quality)) out.quality = s["quality"] as Quality;
    if (s["preview"] === true || s["preview"] === 1 || s["preview"] === "1") out.preview = true;
    return out;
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
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <LondonHome
      search={search}
      setView={(id) => void navigate({ to: ".", search: (prev) => ({ ...prev, view: id }), replace: true })}
    />
  );
}
