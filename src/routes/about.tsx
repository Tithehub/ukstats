import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MISSION, POSITIONING, SLOGAN } from "@/lib/brand";

const URL = "https://ukstats.co.uk/about";
const TITLE = "About UKStats — Understanding Britain and the World Through Data";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: POSITIONING },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: POSITIONING },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { property: "og:image", content: "https://ukstats.co.uk/og/ukstats-live.jpg" },
      { name: "twitter:image", content: "https://ukstats.co.uk/og/ukstats-live.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: AboutPage,
});

const LINKS = [
  { to: "/sources", label: "Sources we use" },
  { to: "/press", label: "Press kit and editorial standards" },
  { to: "/calendar", label: "Release calendar" },
  { to: "/terms", label: "Terms & Conditions" },
] as const;

function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-[820px] px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-night-muted">About UKStats</p>
        <h1 className="mt-2 text-3xl font-bold text-balance sm:text-4xl">{SLOGAN}.</h1>
        <p className="mt-6 text-lg leading-relaxed">{POSITIONING}</p>
        <p className="mt-4 text-lg leading-relaxed">{MISSION}</p>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6 text-sm">
          {LINKS.map((l) => (
            <li key={l.to}><Link to={l.to} className="inline-flex min-h-9 items-center underline">{l.label}</Link></li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
