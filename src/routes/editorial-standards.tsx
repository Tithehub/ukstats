import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CONTACT_EMAIL } from "@/lib/brand";
import { fmtDate } from "@/lib/uk-stats";
import { LICENCE_CHECKED, LICENCE_REGISTRY } from "@/lib/licence-registry.data";

const URL = "https://ukstats.co.uk/editorial-standards";
const TITLE = "Editorial standards and corrections — UKStats";
const DESC =
  "How UKStats chooses, checks, revises and corrects figures: who reviews them, the corrections policy, how revisions are recorded and the outside sources used.";

export const Route = createFileRoute("/editorial-standards")({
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
  component: StandardsPage,
});

const RULES = [
  "Every figure comes from an official publisher and links to the release it was read from.",
  "Nothing is estimated, modelled, interpolated or rounded into a different number.",
  "Each figure shows its source, reference period, age and next scheduled release.",
  "Where a public body offers no machine-readable data, the page says “No live feed” and links to the publisher.",
  "Suppressed or unpublished cells stay “Not published”; they never become a number.",
  "Figures from different publishers or methods are shown side by side, never added together.",
  "News headlines, research and model readings are labelled as such and kept apart from official figures.",
  "Sponsors never appear beside a figure, never see figures early and have no say over what is shown.",
  "The same standards apply to every subject, whichever party or organisation a figure concerns.",
];

/** Corrections made since this page opened, newest first. Add a dated entry for each one. */
const CORRECTIONS: { date: string; what: string }[] = [];
const OPENED = "2026-12-27";

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="mt-12 scroll-mt-20 text-2xl font-semibold">
      {children}
    </h2>
  );
}

function StandardsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-[860px] px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          About UKStats
        </p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Editorial standards and corrections</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          UKStats republishes official statistics exactly as their publishers release them. This
          page sets out the rules every figure follows, who is responsible, and what happens when a
          publisher revises a number or we get something wrong.
        </p>

        <H2 id="rules">The rules every figure follows</H2>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
          {RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>

        <H2 id="review">Who reviews the figures</H2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-4">
            <dt className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Responsible editor
            </dt>
            <dd className="mt-2">
              <span className="font-semibold">Marco Mead</span>, founder of UKStats
            </dd>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <dt className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Independent review panel
            </dt>
            <dd className="mt-2">
              Not yet appointed — appointments in progress. Members will be named here, with their
              declared interests, when they are.
            </dd>
          </div>
        </dl>
        <p className="mt-4 leading-relaxed">
          UKStats is currently a single-editor publication. It is recruiting a small independent
          review panel; until members are appointed, no one is named and no review is claimed.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-semibold">What the panel will do</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Check a sample of figures each quarter against the publisher's release</li>
              <li>Check how revisions were handled</li>
              <li>Read the corrections log</li>
              <li>It has no role in editorial direction and no veto over content</li>
            </ul>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-semibold">Who can be appointed</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Experience in official statistics, data journalism or statistical audit</li>
              <li>No current affiliation with a political party or campaign</li>
              <li>Declared interests published beside the member's name</li>
            </ul>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-semibold">How to apply</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Email{" "}
              <a href={`mailto:${CONTACT_EMAIL}?subject=Review%20panel`} className="underline">
                {CONTACT_EMAIL}
              </a>{" "}
              with a short note of your background and any interests to declare.
            </p>
          </div>
        </div>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          UKStats is independent. It is not affiliated with, funded by or endorsed by any government
          body, political party or campaign.
        </p>

        <H2 id="corrections">Corrections policy</H2>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
          <li>
            Anyone can report a suspected error from the{" "}
            <Link to="/contact" className="underline">
              contact page
            </Link>{" "}
            or by email to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
              {CONTACT_EMAIL}
            </a>
            . Please include the page and the publisher's figure.
          </li>
          <li>
            Each report is checked against the publisher's own release. If UKStats shows a figure
            that differs from it, the figure is corrected to the published one.
          </li>
          <li>
            If the publisher's own figure looks wrong, UKStats shows it as filed, says so, and does
            not replace it with a figure of its own.
          </li>
          <li>Corrections are listed below with their date. Entries are not removed.</li>
        </ul>
        <div className="mt-5 rounded-xl border border-border bg-card p-4">
          <h3 className="font-semibold">Corrections log</h3>
          {CORRECTIONS.length ? (
            <ul className="mt-2 space-y-2 text-sm">
              {CORRECTIONS.map((c) => (
                <li key={c.date + c.what}>
                  <span className="font-mono">{fmtDate(c.date)}</span> — {c.what}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No corrections have been recorded since this log opened on {fmtDate(OPENED)}.
            </p>
          )}
        </div>

        <H2 id="revisions">How we handle revisions</H2>
        <p className="mt-4 leading-relaxed">
          Publishers often revise earlier figures. A revision is not a correction: it is the
          publisher's newer number, and UKStats shows it as soon as it is published.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed">
          <li>
            From 11 October 2026, every scheduled check adds each figure's published value to a
            record that can only be added to. The publisher's own date and the time UKStats saw the
            figure are kept separately.
          </li>
          <li>History before that date is not reconstructed.</li>
          <li>
            If a publisher does not answer, the last verified figure stays on show with its original
            dates and is marked as held; it is never presented as newly published.
          </li>
          <li>
            A figure's published history is on its “Full history” page, and its “Explained” page
            says what it measures and who publishes it.
          </li>
          <li>
            Figures that public bodies do not publish are listed on{" "}
            <Link to="/not-published" className="underline">
              Figures not published
            </Link>
            , with who to ask.
          </li>
        </ul>

        <H2 id="sources">Outside sources and when their terms were last checked</H2>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          Every outside provider UKStats reads, what it is used for, and the provider's own terms.
          The terms of all providers below were last checked on {fmtDate(LICENCE_CHECKED)}. Each
          figure's own publication date is shown on the figure. The full list of statistical
          publishers is on{" "}
          <Link to="/sources" className="underline">
            Official sources
          </Link>
          .
        </p>
        <div className="mt-4 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-muted/50 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Provider
                </th>
                <th scope="col" className="px-3 py-2">
                  Used for
                </th>
                <th scope="col" className="px-3 py-2">
                  Terms checked
                </th>
              </tr>
            </thead>
            <tbody>
              {LICENCE_REGISTRY.map((s) => (
                <tr key={s.id} className="border-t border-border align-top">
                  <th scope="row" className="px-3 py-2 font-medium">
                    <a href={s.termsUrl} target="_blank" rel="noreferrer" className="underline">
                      {s.provider}
                    </a>
                  </th>
                  <td className="px-3 py-2 text-muted-foreground">{s.usedFor}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                    {fmtDate(LICENCE_CHECKED)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-6 text-sm">
          {(
            [
              ["/about", "About UKStats"],
              ["/sources", "Official sources"],
              ["/status", "Source availability"],
              ["/calendar", "Release calendar"],
              ["/business-model", "How UKStats is funded"],
            ] as const
          ).map(([to, label]) => (
            <li key={to}>
              <Link to={to} className="inline-flex min-h-11 items-center underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
