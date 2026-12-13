import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Zap } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { LIVE_MODULES } from "@/lib/live/source";
import { LiveStreamPanel } from "@/components/LiveStreamPanel";
import { LIVE_STREAM_ID } from "@/lib/brand";
import { liveStreamQuery } from "@/lib/live-stream.functions";

const thumbFor = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export const Route = createFileRoute("/live/")({
  head: ({ loaderData }) => { const thumb = thumbFor((loaderData as { id?: string } | null | undefined)?.id ?? LIVE_STREAM_ID); return {
    meta: [
      { title: "UKStats LIVE — live UK data and the 24/7 official figures stream" },
      { name: "description", content: "UKStats LIVE: Great Britain's electricity demand and generation as it happens, plus the 24/7 stream of official UK figures. Every reading sourced and timed." },
      { property: "og:title", content: "UKStats Live — official UK figures, 24/7" },
      { property: "og:description", content: "A round-the-clock stream of official UK statistics. Nothing guessed." },
      { property: "og:type", content: "video.other" },
      { property: "og:image", content: thumb },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: thumb },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/live" }],
  }; },
  loader: ({ context }) => context.queryClient.ensureQueryData(liveStreamQuery).catch(() => null),
  component: LivePage,
});

function LivePage() {
  return (
    <div className="min-h-screen bg-night font-sans text-night-fg">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-black">UKStats LIVE</h1>
        <p className="mt-2 max-w-2xl text-night-muted">Live intelligence from official publishers. Every reading shows where it came from and when it was measured.</p>

        <section aria-labelledby="modules-h" className="mt-8">
          <h2 id="modules-h" className="text-xl font-semibold">Live modules</h2>
          <p className="mt-1 text-[14px] text-night-muted">Also in Energy: <Link to="/live/energy/prices" className="font-medium text-electric-soft underline underline-offset-2">household and business energy prices, bills and consumption by year</Link>.</p>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {LIVE_MODULES.map((m) => m.open && m.to ? (
              <li key={m.id} className="sm:col-span-2">
                <Link to={m.to} className="flex h-full flex-col gap-2 rounded-xl border border-electric/60 bg-night-panel p-5 transition-colors hover:border-electric focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric">
                  <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-fresh"><span aria-hidden="true" className="size-2 rounded-full bg-fresh" />Open now</span>
                  <span className="flex items-center gap-2 text-2xl font-semibold"><Zap aria-hidden="true" className="size-6 text-electric" />{m.name} LIVE</span>
                  <span className="text-[14px] leading-snug text-night-muted">{m.summary}</span>
                  <span className="mt-auto inline-flex items-center gap-1 text-[14px] font-medium text-electric-soft">Open the dashboard<ArrowRight aria-hidden="true" className="size-4" /></span>
                </Link>
              </li>
            ) : (
              <li key={m.id} className="flex flex-col gap-1 rounded-xl border border-night-line bg-night-panel/60 p-5">
                <span className="font-mono text-[11px] uppercase tracking-wider text-night-muted">Coming soon</span>
                <span className="text-lg font-semibold text-night-muted">{m.name} LIVE</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="stream-h" className="mt-10">
          <h2 id="stream-h" className="text-xl font-semibold">The 24/7 stream</h2>
          <p className="mt-1 text-night-muted">Official figures, read out and shown with their source, date and next release. Share it with anyone.</p>
          <LiveStreamPanel showLiveLink={false} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
