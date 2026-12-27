import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { QuoteForm, TierGrid } from "@/components/business/QuoteForm";
import { LICENCE_TIERS } from "@/lib/institutional";

const URL = "https://ukstats.co.uk/licensing";
const TITLE = "Licensing for organisations — branded, sourced, auditable statistics | UKStats";
const DESC =
  "Licence a branded, sourced and auditable stream, dashboard, widgets or data feed of official statistics for your newsroom, council or organisation. Quoted on request.";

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
          figure. Tell us what you need and we will send a written quote — there is no online
          checkout on this page.
        </p>
        <a
          href="#quote"
          className="mt-5 inline-flex min-h-11 items-center rounded-md bg-primary px-5 font-semibold text-primary-foreground"
        >
          Request a quote
        </a>

        <section aria-labelledby="tiers" className="mt-12">
          <h2 id="tiers" className="text-2xl font-semibold">
            Three levels
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Prices shown are the published prices of the parts each level is built from. Your quote
            depends on the outputs and countries you choose.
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
              options={[
                ...LICENCE_TIERS.map((t) => `${t.name} — ${t.price}`),
                "Institutional sponsorship",
                "Not sure yet",
              ]}
            />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            A streamer or small venue wanting one branded screen can{" "}
            <Link to="/rent" className="underline">
              price it and set it up online
            </Link>
            .
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
