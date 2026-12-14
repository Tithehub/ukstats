import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { MonitorPlay, Zap } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { EnergyDashboard, type Range } from "@/components/live/EnergyDashboard";
import { energyNowQuery } from "@/lib/live/energy/energy.functions";

const URL = "https://ukstats.co.uk/live/energy";
const TITLE = "UK electricity live: demand, generation mix and grid frequency | UKStats LIVE";
const DESCRIPTION =
  "Live Great Britain electricity: demand, generation by source, renewable share, grid frequency, imports and exports, carbon intensity and wholesale price. Official sources, every reading timed.";
const RANGES: readonly Range[] = ["1h", "24h", "7d", "30d"];

export const Route = createFileRoute("/live/energy")({
  validateSearch: (s: Record<string, unknown>): { range?: Range } => {
    const r = s["range"];
    return typeof r === "string" && (RANGES as readonly string[]).includes(r) && r !== "24h"
      ? { range: r as Range }
      : {};
  },
  // The page still renders if the first read fails: the dashboard retries every minute.
  loader: ({ context }) =>
    context.queryClient
      .ensureQueryData(energyNowQuery())
      .then(() => null)
      .catch(() => null),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      {
        property: "og:title",
        content: "UK electricity live — demand, generation mix and grid frequency",
      },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Dataset",
          name: "Great Britain live electricity demand, generation mix and grid frequency",
          description: DESCRIPTION,
          url: URL,
          isAccessibleForFree: true,
          spatialCoverage: "Great Britain",
          keywords: [
            "UK electricity demand live",
            "Great Britain electricity generation",
            "UK grid frequency",
            "UK renewable energy live",
            "UK electricity carbon intensity",
            "UK electricity imports and exports",
          ],
          creator: { "@type": "Organization", name: "UKStats", url: "https://ukstats.co.uk" },
          isBasedOn: [
            "https://bmrs.elexon.co.uk/",
            "https://carbonintensity.org.uk/",
            "https://www.solar.sheffield.ac.uk/pvlive/",
          ],
        }),
      },
    ],
  }),
  errorComponent: (_: ErrorComponentProps) => <PageLoadError />,
  notFoundComponent: () => <PageNotFound />,
  component: EnergyPage,
});

function EnergyPage() {
  const range = Route.useSearch().range ?? "24h";
  const navigate = Route.useNavigate();
  return (
    <div className="min-h-screen bg-night font-sans text-night-fg">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-night-muted">
          <Link to="/live" className="hover:text-electric-soft">
            UKStats LIVE
          </Link>{" "}
          · Energy
        </p>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)] items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              <Zap aria-hidden="true" className="size-7 shrink-0 text-electric" />
              Great Britain's electricity, live
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-night-muted">
              How much electricity Great Britain is using, where it is coming from and how clean it
              is — from Elexon, the National Energy System Operator and Sheffield Solar. Every
              reading shows the time it was measured.
            </p>
          </div>
          <Link
            to="/live/energy/watch"
            className="inline-flex min-h-11 items-center gap-2 justify-self-start rounded-md border border-night-line px-4 text-[14px] font-medium hover:border-electric hover:text-electric-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric"
          >
            <MonitorPlay aria-hidden="true" className="size-4" />
            Broadcast view
          </Link>
        </div>
        <EnergyDashboard
          range={range}
          onRange={(r) =>
            void navigate({
              to: ".",
              search: r === "24h" ? {} : { range: r },
              replace: true,
              resetScroll: false,
            })
          }
        />
      </main>
      <SiteFooter />
    </div>
  );
}
