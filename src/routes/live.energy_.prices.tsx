import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { PoundSterling } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PageLoadError, PageNotFound } from "@/components/layout/PageFeedback";
import { EnergyPrices } from "@/components/live/EnergyPrices";
import { PRICE_VIEWS, type PriceView } from "@/components/live/energy-price-views";
import { PRICE_RANGES, type Fuel, type PriceRange } from "@/lib/live/energy/prices";

const URL = "https://ukstats.co.uk/live/energy/prices";
const TITLE =
  "UK energy prices: household and business electricity and gas price history | UKStats";
const DESCRIPTION =
  "Official UK electricity and gas prices by year: household unit prices, standing costs and typical bills, business prices by size, electricity consumption since 1960, European price rankings and a cost calculator.";

export const Route = createFileRoute("/live/energy_/prices")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { view?: PriceView; fuel?: Fuel; range?: PriceRange } => {
    const v = s["view"],
      f = s["fuel"],
      r = s["range"];
    return {
      ...(typeof v === "string" && v !== "household" && PRICE_VIEWS.some((x) => x.id === v)
        ? { view: v as PriceView }
        : {}),
      ...(f === "gas" ? { fuel: "gas" as const } : {}),
      ...(typeof r === "string" && r !== "all" && PRICE_RANGES.some((x) => x.id === r)
        ? { range: r as PriceRange }
        : {}),
    };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      {
        property: "og:title",
        content: "UK energy prices — household and business electricity and gas, year by year",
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
          name: "UK household and business electricity and gas prices by year",
          description: DESCRIPTION,
          url: URL,
          isAccessibleForFree: true,
          spatialCoverage: "United Kingdom",
          keywords: [
            "UK electricity prices",
            "UK gas prices",
            "average UK household energy bill",
            "UK business electricity prices",
            "UK business gas prices",
            "UK energy price history",
            "UK electricity consumption",
            "European electricity price comparison",
            "UK energy cost calculator",
          ],
          creator: { "@type": "Organization", name: "UKStats", url: "https://ukstats.co.uk" },
          isBasedOn: [
            "https://www.gov.uk/government/collections/quarterly-energy-prices",
            "https://www.gov.uk/government/statistical-data-sets/historical-electricity-data",
            "https://ec.europa.eu/eurostat/",
          ],
        }),
      },
    ],
  }),
  errorComponent: (_: ErrorComponentProps) => <PageLoadError />,
  notFoundComponent: () => <PageNotFound />,
  component: PricesPage,
});

function PricesPage() {
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  const view = s.view ?? "household",
    fuel = s.fuel ?? "electricity",
    range = s.range ?? "all";
  return (
    <div className="min-h-screen bg-night font-sans text-night-fg">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-night-muted">
          <Link to="/live" className="hover:text-electric-soft">
            UKStats LIVE
          </Link>{" "}
          ·{" "}
          <Link to="/live/energy" className="hover:text-electric-soft">
            Energy
          </Link>{" "}
          · Prices
        </p>
        <h1 className="mt-2 flex items-center gap-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          <PoundSterling aria-hidden="true" className="size-7 shrink-0 text-electric" />
          UK energy prices and consumption
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-night-muted">
          What households and businesses have paid for electricity and gas, year by year, and how
          much electricity the country uses — from the government's published tables. Yearly
          statistics, each with its table and publication date; nothing here is a live price.
        </p>
        <EnergyPrices
          view={view}
          fuel={fuel}
          range={range}
          onChange={(n) => {
            const next = { view: n.view ?? view, fuel: n.fuel ?? fuel, range: n.range ?? range };
            void navigate({
              to: ".",
              replace: true,
              resetScroll: false,
              search: {
                ...(next.view !== "household" ? { view: next.view } : {}),
                ...(next.fuel === "gas" ? { fuel: "gas" as const } : {}),
                ...(next.range !== "all" ? { range: next.range } : {}),
              },
            });
          }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
