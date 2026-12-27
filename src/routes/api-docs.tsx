import { CATALOGUE_PATH, OPENAPI_PATH } from "@/lib/ai-discovery";
import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { QuoteForm, TierGrid } from "@/components/business/QuoteForm";
import { API_TIERS } from "@/lib/institutional";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

const URL = "https://ukstats.co.uk/api-docs";
const TITLE = "Open data API — UKStats register in JSON and CSV";
const DESC =
  "JSON and CSV data feed for eligible figures on the UK National Data Register, with source, period and publication date. Free for non-commercial use; commercial use requires a licence.";

export const Route = createFileRoute("/api-docs")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: ApiDocs,
});

const BASE = "https://ukstats.co.uk/api/public/v1/metrics";
const EXAMPLES = [
  { label: "Eligible figures (JSON)", url: BASE },
  { label: "Eligible figures (CSV)", url: `${BASE}?format=csv` },
  { label: "One category", url: `${BASE}?category=Finance` },
  { label: "One figure", url: `${BASE}?id=uk-cpi` },
  {
    label: "Country register (replace fr with a registered country code)",
    url: "https://ukstats.co.uk/api/public/v1/countries/fr/metrics",
  },
  {
    label: "Country register CSV",
    url: "https://ukstats.co.uk/api/public/v1/countries/fr/metrics?format=csv",
  },
  {
    label: "Country published history",
    url: "https://ukstats.co.uk/api/public/v1/countries/fr/history/hicp",
  },
  {
    label: "Country published history CSV",
    url: "https://ukstats.co.uk/api/public/v1/countries/fr/history/hicp?format=csv",
  },
];
const MACHINE_FILES = [
  { label: "Guide for AI assistants", url: "https://ukstats.co.uk/llms.txt" },
  { label: "Price list (JSON)", url: `https://ukstats.co.uk${CATALOGUE_PATH}` },
  { label: "Feed description (OpenAPI)", url: `https://ukstats.co.uk${OPENAPI_PATH}` },
];

function ApiDocs() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 space-y-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold">Open data API</h1>
          <p className="text-muted-foreground">
            Eligible figures on the register are available free, without an API key, for
            non-commercial use. Each record carries source information, reference period,
            publication date and next scheduled release where available. Check the original
            publisher's terms before reusing data.
          </p>
        </header>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Endpoints</h2>
          <ul className="space-y-2">
            {EXAMPLES.map((e) => (
              <li key={e.url} className="rounded-lg border border-border bg-card p-3">
                <div className="text-sm text-muted-foreground">{e.label}</div>
                <a
                  href={e.url}
                  className="font-mono text-sm break-all text-primary underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  GET {e.url}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-3">
          <h2 id="ai" className="text-xl font-semibold">
            For AI assistants and software
          </h2>
          <p className="text-sm text-muted-foreground">
            Three plain files describe UKStats to software: a short guide, the full price list and a
            description of every feed address above. An assistant can also prepare a purchase for
            you: it gets the link for a report, sponsorship or rented stream, or sends a quote
            request. It can never pay — you open the link, sign in and pay by card yourself.
          </p>
          <ul className="space-y-2">
            {MACHINE_FILES.map((e) => (
              <li key={e.url} className="rounded-lg border border-border bg-card p-3">
                <div className="text-sm text-muted-foreground">{e.label}</div>
                <a
                  href={e.url}
                  className="font-mono text-sm break-all text-primary underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {e.url}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Fields</h2>
          <p className="text-sm text-muted-foreground font-mono">
            id, category, subcategory, title, value, sub, period, asOf, nextDue, cadence, status,
            source, sourceUrl, derivedFrom, note
          </p>
          <p className="text-sm text-muted-foreground">
            <code>status</code> is <code>ok</code>, <code>unavailable</code> (source temporarily
            unreachable) or <code>no-feed</code> (publisher offers no machine-readable data).
            Responses are cached for five minutes and open to any website (CORS).
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Attribution</h2>
          <p className="text-sm text-muted-foreground">
            Please credit the original publisher named in <code>source</code>, and “via UKStats
            (ukstats.co.uk)”.
          </p>
        </section>
        <section aria-labelledby="tiers" className="space-y-4">
          <h2 id="tiers" className="text-xl font-semibold">
            Free, Personal, Professional and Team
          </h2>
          <p className="text-sm text-muted-foreground">
            The open feed above stays free and needs no key. Personal is for one person's
            non-commercial use only. Professional is the first commercial tier. Paid tiers are set
            up by hand after a request: we agree your terms in writing and send your access details
            by email.
          </p>
          <TierGrid tiers={API_TIERS} />
        </section>
        <section
          aria-labelledby="licence"
          className="space-y-2 rounded-xl border border-border bg-card p-4"
        >
          <h2 id="licence" className="text-xl font-semibold">
            Commercial use requires a licence
          </h2>
          <p className="text-sm text-muted-foreground">
            The free feed is for personal, educational and non-commercial use, with attribution. The
            Personal tier is non-commercial too. Using the feed in paid work, inside a paid product,
            reselling it or redistributing it in bulk requires a Professional or Team licence, or an
            institutional licence, from UKStats. A UKStats licence covers UKStats' own collection
            and delivery; the original publisher's terms still apply to the figures themselves, and
            sources whose terms do not allow commercial use are left out of paid feeds.
          </p>
          <p className="text-sm">
            <Link to="/licensing" className="underline">
              Licensing for organisations
            </Link>{" "}
            ·{" "}
            <Link to="/editorial-standards" className="underline">
              Editorial standards
            </Link>
          </p>
        </section>
        <section id="request" aria-label="Request a licence" className="scroll-mt-20 space-y-4">
          <h2 className="text-xl font-semibold">Request Personal, Professional or Team access</h2>
          <div className="rounded-xl border border-border bg-card p-5">
            <QuoteForm
              kind="Data feed licence"
              form="data-feed"
              submit="Request access"
              options={API_TIERS.filter((t) => t.id !== "free").map(
                (t) => `${t.name} — ${t.price}`,
              )}
            />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
