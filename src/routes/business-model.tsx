import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ProductGrid } from "@/components/business/ProductGrid";
import { COUNTRIES } from "@/lib/countries";
import { SPONSOR_POUNDS } from "@/lib/products";
import { CEILING_LABEL, NETWORK_PLACES, sponsorCeiling } from "@/lib/institutional";

const URL = "https://ukstats.co.uk/business-model";
const TITLE = "How UKStats is funded — business model and its limits";
const DESC =
  "What UKStats sells, what stays free, the limit of small sponsorships and reports, and the conditions on its data feed, licensing and institutional offers.";

export const Route = createFileRoute("/business-model")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: BusinessModelPage,
});

const CONDITIONS = [
  "Every statistic on the public site stays free, complete and sourced. Nothing is moved behind a paywall.",
  "Customers pay for branding, hosting, delivery and a licence — never for a different or earlier number.",
  "No customer or sponsor can edit, hide or reorder a figure.",
  "Paid outputs carry only sources whose own terms allow commercial use.",
  "Political parties, campaign groups, gambling and payday lenders are not accepted as sponsors.",
  "Sponsors are never placed beside a figure, in a widget or on a share image.",
  "Every customer is approved before anything goes live, and an agreement can be ended if these rules are broken.",
];

const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;

function BusinessModelPage() {
  const places = COUNTRIES.length + 1;
  const c = sponsorCeiling(places);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          About UKStats
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">How UKStats is funded</h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">
          A free public register still has to pay for itself. This page says plainly what is sold,
          how far small payments can go, and the terms on which larger customers are taken on.
        </p>

        <section aria-labelledby="mix" className="mt-12">
          <h2 id="mix" className="text-2xl font-semibold">
            Where the income comes from
          </h2>
          <p className="mt-2 max-w-3xl leading-relaxed">
            Three things are sold today: sponsorship, the statistics under a customer's own brand,
            and PDF reports. Donations are paused and there is no advertising network.
          </p>
          <p className="mt-4 w-fit rounded-xl border border-border bg-card px-4 py-3 text-lg font-semibold">
            Revenue to date: £0
          </p>
          <p className="mt-4 max-w-3xl leading-relaxed">
            No sponsor or licensee has any role in editorial selection, figure inclusion, or
            corrections.
          </p>
          <div className="mt-6">
            <ProductGrid from="/business-model" />
          </div>
        </section>

        <section aria-labelledby="ceiling" className="mt-12">
          <h2 id="ceiling" className="text-2xl font-semibold">
            The limit of small payments
          </h2>
          <p className="mt-2 max-w-3xl leading-relaxed">
            Sponsorship places are deliberately few, so sponsors stay away from the figures. The sum
            below is the number of places of each kind multiplied by its list price. {CEILING_LABEL}
          </p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[480px] text-left text-sm">
              <tbody>
                <tr className="border-b border-border">
                  <th scope="row" className="px-3 py-2 font-medium">
                    Network title sponsor — 1 place × £
                    {SPONSOR_POUNDS.sponsor_network_title_monthly}
                  </th>
                  <td className="px-3 py-2 text-right font-mono">{pounds(c.title)}</td>
                </tr>
                <tr className="border-b border-border">
                  <th scope="row" className="px-3 py-2 font-medium">
                    Network sponsors — {NETWORK_PLACES} places × £
                    {SPONSOR_POUNDS.sponsor_network_monthly}
                  </th>
                  <td className="px-3 py-2 text-right font-mono">{pounds(c.network)}</td>
                </tr>
                <tr className="border-b border-border">
                  <th scope="row" className="px-3 py-2 font-medium">
                    Country sponsors — {places} places (one per country) × £
                    {SPONSOR_POUNDS.sponsor_country_monthly}
                  </th>
                  <td className="px-3 py-2 text-right font-mono">{pounds(c.country)}</td>
                </tr>
                <tr className="bg-muted/50">
                  <th scope="row" className="px-3 py-2 font-semibold">
                    {CEILING_LABEL}
                  </th>
                  <td className="px-3 py-2 text-right font-mono font-semibold">
                    {pounds(c.total)} a month
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">
            Supporter lines from £{SPONSOR_POUNDS.supporter_monthly} a month and single reports add
            to it, but only in proportion to the number of visitors and are not counted above. Small
            payments alone will not fund a full editorial team — which is why the offers below
            exist.
          </p>
        </section>

        <section aria-labelledby="institutional" className="mt-12">
          <h2 id="institutional" className="text-2xl font-semibold">
            Offers for organisations, and their conditions
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {(
              [
                [
                  "/licensing",
                  "Institutional licensing",
                  "Guide prices from £1,800 a year, quoted in writing.",
                ],
                [
                  "/api-docs",
                  "Data feed",
                  "Free and Personal are non-commercial; Professional is the first commercial tier.",
                ],
                [
                  "/bespoke",
                  "Bespoke work",
                  "A day rate, a monthly retainer or a six-month paid pilot.",
                ],
              ] as const
            ).map(([to, t, d]) => (
              <li key={to} className="rounded-xl border border-border bg-card p-4">
                <Link to={to} className="font-semibold underline">
                  {t}
                </Link>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ul>
          <ul className="mt-6 list-disc space-y-2 pl-5 leading-relaxed">
            {CONDITIONS.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="mt-6 text-sm">
            <Link to="/editorial-standards" className="underline">
              Editorial standards and corrections
            </Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
