import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { QuoteForm } from "@/components/business/QuoteForm";
import { BESPOKE } from "@/lib/institutional";

const URL = "https://ukstats.co.uk/bespoke";
const TITLE = "Bespoke work — day rate, retainer and paid pilot | UKStats";
const DESC =
  "Bespoke work on official statistics from UKStats: a day rate, a monthly retainer of analyst hours, or a six-month paid pilot. Every figure sourced and dated.";

export const Route = createFileRoute("/bespoke")({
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
  component: BespokePage,
});

const TERMS = [
  "The work, the price and the delivery date are agreed in writing before anything starts.",
  "Every figure delivered carries its publisher, reference period, publication date and a link to the original release.",
  "Nothing is estimated or modelled. A figure a public body has not published is reported as “Not published”.",
  "Bespoke work does not buy a say over the public register: no customer can add, remove or reorder a figure there.",
  "Customer names and logos are never shown publicly unless the customer has agreed.",
];

function BespokePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          For organisations
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Bespoke work</h1>
        <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
          When a licence is not enough: a defined piece of work on official statistics, done to the
          same sourcing rules as the public register. Prices are ranges; the exact figure is in your
          written quote.
        </p>

        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {BESPOKE.map((b) => (
            <li key={b.id} className="flex flex-col rounded-xl border border-border bg-card p-5">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {b.name}
              </h2>
              <p className="mt-2 text-xl font-semibold">{b.price}</p>
              <p className="mt-3 text-sm text-muted-foreground">{b.what}</p>
            </li>
          ))}
        </ul>

        <section aria-labelledby="terms" className="mt-12">
          <h2 id="terms" className="text-2xl font-semibold">
            How it works
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
            {TERMS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <li>
              <Link to="/licensing" className="inline-flex min-h-11 items-center underline">
                Licensing for organisations
              </Link>
            </li>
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
          </ul>
        </section>

        <section id="quote" aria-label="Ask about bespoke work" className="mt-12 scroll-mt-20">
          <h2 className="text-2xl font-semibold">Ask about bespoke work</h2>
          <div className="mt-5 rounded-xl border border-border bg-card p-5">
            <QuoteForm
              kind="Bespoke work"
              form="bespoke"
              options={[...BESPOKE.map((b) => `${b.name} — ${b.price}`), "Not sure yet"]}
            />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
