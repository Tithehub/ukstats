import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { QuoteForm, TierGrid } from "@/components/business/QuoteForm";
import { LEGACY_LABEL, LEGACY_OPTIONS, LICENCE_TIERS } from "@/lib/institutional";

const URL = "https://ukstats.co.uk/licensing";
const TITLE = "Licensing for organisations — branded, sourced, auditable statistics | UKStats";
const DESC =
  "Licence sourced, auditable official statistics for your newsroom, council or organisation. Guide prices from £1,800 a year; every licence is quoted in writing.";

export const Route = createFileRoute("/licensing")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: LicensingPage,
});

const WHY: [string, string][] = [
  [
    "Audit trail",
    "From 11 October 2026 every scheduled check records each figure's published value, the publisher's own date and the time UKStats saw it. Earlier history is never reconstructed.",
  ],
  [
    "Provenance on every figure",
    "Publisher, link to the original release, reference period, publication date and next scheduled release travel with each number, on screen and in the data feed.",
  ],
  [
    "Figures never change",
    "You brand the output; you cannot edit, hide or override a number. A figure the publisher has not released says “Not published”.",
  ],
  [
    "Embeddable",
    "Widgets, a hosted page, a 1920×1080 broadcast source for screens and OBS, and JSON or CSV for your own tools.",
  ],
  [
    "Cleared sources only",
    "Paid outputs carry only sources whose own terms allow commercial use. Each provider's terms are recorded and re-checked.",
  ],
  [
    "The public register stays free",
    "Licensing pays for the free site. No statistic is moved behind a paywall, for you or anyone else.",
  ],
];

function LicensingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          For organisations
        </p>
        <h1 className="mt-2 text-3xl font-bold text-balance sm:text-4xl">
          Licence a branded, sourced, auditable stream for your newsroom, council or organisation
        </h1>
        <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
          Official statistics under your own name, with the source and dates attached to every
          figure. Guide prices are below; tell us what you need and we will send a written quote —
          there is no online checkout on this page.
        </p>
        <a
          href="#quote"
          className="mt-5 inline-flex min-h-11 items-center rounded-md bg-primary px-5 font-semibold text-primary-foreground"
        >
          Request a quote
        </a>

        <section aria-labelledby="tiers" className="mt-12">
          <h2 id="tiers" className="text-2xl font-semibold">
            Guide prices
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            These are “from” guide prices for a year. Your written quote depends on users, outputs
            and countries. Enterprise and institutional sponsorship are always quoted on
            application.
          </p>
          <div className="mt-5">
            <TierGrid tiers={LICENCE_TIERS} />
          </div>
        </section>

        <section aria-labelledby="why" className="mt-12">
          <h2 id="why" className="text-2xl font-semibold">
            What an organisation gets
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WHY.map(([t, d]) => (
              <li key={t} className="rounded-xl border border-border bg-card p-4">
                <h3 className="font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ul>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <li>
              <Link
                to="/editorial-standards"
                className="inline-flex min-h-11 items-center underline"
              >
                Editorial standards and corrections
              </Link>
            </li>
            <li>
              <Link to="/bespoke" className="inline-flex min-h-11 items-center underline">
                Bespoke work: day rate, retainer and paid pilot
              </Link>
            </li>
            <li>
              <Link to="/api-docs" className="inline-flex min-h-11 items-center underline">
                Data feed tiers
              </Link>
            </li>
            <li>
              <Link
                to="/world-compare"
                search={{ countries: "GBR,FRA,USA" }}
                className="inline-flex min-h-11 items-center underline"
              >
                Compare the UK with other countries
              </Link>
            </li>
            <li>
              <Link to="/embed" className="inline-flex min-h-11 items-center underline">
                Free widgets
              </Link>
            </li>
            <li>
              <Link to="/business-model" className="inline-flex min-h-11 items-center underline">
                How UKStats is funded
              </Link>
            </li>
          </ul>
        </section>

        <section id="quote" aria-label="Request a quote" className="mt-12 scroll-mt-20">
          <h2 className="text-2xl font-semibold">Request a quote</h2>
          <div className="mt-5 rounded-xl border border-border bg-card p-5">
            <QuoteForm
              kind="Institutional licence"
              form="licensing"
              options={[...LICENCE_TIERS.map((t) => `${t.name} — ${t.price}`), "Not sure yet"]}
            />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Customer names and logos are never shown publicly unless the customer has agreed.
          </p>
        </section>

        <section aria-labelledby="legacy" className="mt-12">
          <h2 id="legacy" className="text-lg font-semibold">
            {LEGACY_LABEL}
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            These older small payments stay on sale for individuals, streamers and local businesses.
            They are bought online and are separate from an institutional licence.
          </p>
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border text-sm">
            {LEGACY_OPTIONS.map((o) => (
              <li key={o.name} className="flex flex-wrap items-center justify-between gap-x-4 px-4">
                <Link to={o.to} className="inline-flex min-h-11 items-center underline">
                  {o.name}
                </Link>
                <span className="py-2 text-muted-foreground">{o.price}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
