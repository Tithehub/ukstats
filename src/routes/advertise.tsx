import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { supabase } from "@/integrations/supabase/client";
import { SponsorPlans } from "@/components/sponsor/SponsorPlans";
import { SponsorPreview } from "@/components/sponsor/SponsorPreview";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { Button } from "@/components/ui/button";
import { SPONSORSHIP_PAUSED as FUNDING_PAUSED } from "@/lib/funding-policy";
import { AudienceFigures } from "@/components/business/AudienceFigures";
import { ProductGrid } from "@/components/business/ProductGrid";
import mediaKit from "@/assets/ukstats-media-kit.pdf.asset.json";

export const Route = createFileRoute("/advertise")({
  head: () => ({
    meta: [
      { title: "Advertise on UKStats — sponsorship from £5 a month" },
      {
        name: "description",
        content:
          "Sponsor UKStats with a clearly labelled text placement. Sponsors never appear beside figures and never see or influence the data.",
      },
      { property: "og:title", content: "Sponsor UKStats" },
      {
        property: "og:description",
        content:
          "Keep official statistics free. Clearly labelled sponsorship, never beside a figure.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ukstats.co.uk/advertise" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/advertise" }],
  }),
  component: AdvertisePage,
});

const WHERE: [string, string][] = [
  [
    "Across the website",
    "The “Supported by” line and the rotating banner in the footer area of statistics pages, plus the sponsors page and business directory.",
  ],
  [
    "On the live broadcast",
    "Network and country plans add a sponsor box with your own QR code on the UKStats stream and on rented backdrops.",
  ],
  [
    "Never beside a figure",
    "No sponsor appears on a figure card, a widget, a share picture or a political page.",
  ],
];
const FAQ: [string, string][] = [
  [
    "How do I buy?",
    "Sign in, choose a plan above and pay by card. You then add your name, link and (on Sponsor plans) a tagline and banner.",
  ],
  [
    "When does my line appear?",
    "After it has been checked against the rules below. You can edit it at any time from your sponsor dashboard.",
  ],
  [
    "Can I cancel?",
    "Yes, at any time from your sponsor dashboard. Your line stays until the end of the period you have paid for.",
  ],
  [
    "Do sponsors influence the figures?",
    "No. Every figure comes from its official publisher with its source and date. Sponsors never see figures early.",
  ],
  [
    "Who else appears?",
    "Businesses founded by UKStats' founder are shown as founder's ventures, separately from paying sponsors, and only in places no sponsor has taken.",
  ],
  [
    "How big is the audience?",
    "The measured figures, their dates and their limits are in the audience section above. Nothing there is estimated.",
  ],
];

const RULES = [
  "Sponsors never appear on a figure card, an embed widget or a share image.",
  "Sponsors never see figures early and have no say over what we publish.",
  "Text and logo only — no tracking scripts, pop-ups or autoplay.",
  "We don't accept political parties, campaign groups, gambling or payday lenders.",
  "No sponsor is shown on political pages.",
  "We can end a sponsorship at any time if these rules are broken.",
];

function AdvertisePage() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setState("sending");
    const { error } = await supabase.from("sponsor_enquiries").insert({
      name: v("name").slice(0, 200),
      email: v("email").slice(0, 320),
      company: v("company").slice(0, 200),
      website: v("website").slice(0, 500) || null,
      message: v("message").slice(0, 2000) || null,
    });
    if (!error) window.__lovableEvents?.track?.("project.enquiry_sent", { form: "sponsorship" });
    setState(error ? "error" : "sent");
  }

  const field = "mt-1 w-full rounded-md border border-night-line bg-night-panel px-3 py-2 text-sm";
  return (
    <div className="min-h-screen bg-night text-foreground">
      <PaymentTestModeBanner />
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-electric">
          For business
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-balance sm:text-4xl">
          Advertise on UKStats
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-night-muted">
          Put your business beside a free public service: official UK and world statistics, and a
          24-hour live broadcast of them. Sponsorship is clearly labelled, never sits next to a
          figure, and you can cancel at any time.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href="#plans"
            className="inline-flex min-h-11 items-center rounded-md bg-electric px-5 text-sm font-semibold text-night"
          >
            See plans — from £5/month
          </a>
          <a
            href="#enquire"
            className="inline-flex min-h-11 items-center rounded-md border border-night-line px-5 text-sm font-medium"
          >
            Enquire
          </a>
          <a
            href={mediaKit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-md border border-night-line px-5 text-sm font-medium"
          >
            Download the media kit (PDF)
          </a>
        </div>

        <section aria-labelledby="where" className="mt-12">
          <h2 id="where" className="text-xl font-semibold">
            Where you appear
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {WHERE.map(([t, d]) => (
              <li key={t} className="rounded-xl border border-night-line bg-night-panel/50 p-4">
                <p className="font-semibold">{t}</p>
                <p className="mt-1 text-sm text-night-muted">{d}</p>
              </li>
            ))}
          </ul>
        </section>

        <h2 id="plans" className="mt-12 scroll-mt-20 text-xl font-semibold">
          {FUNDING_PAUSED ? "Sponsorship plans — payments paused" : "Choose a plan"}
        </h2>
        <p className="mt-2 text-sm text-night-muted">
          Sign in, choose a plan and pay by card. Your line is checked against the rules before it
          appears.
        </p>
        <Button asChild variant="outline" className="mt-3">
          <Link to="/sponsor-dashboard">Manage my sponsorship</Link>
        </Button>
        <SponsorPlans />
        <div className="mt-6 rounded-xl border border-night-line bg-night-panel/50 p-4">
          <p className="font-semibold">
            Institutional sponsor — from £5,000 a year, on application
          </p>
          <p className="mt-1 text-sm text-night-muted">
            For universities, foundations, trade bodies and larger companies. Agreed in writing,
            clearly labelled and never placed beside a figure; the same exclusions apply.
          </p>
          <Link
            to="/licensing"
            hash="quote"
            className="mt-2 inline-flex min-h-11 items-center text-sm text-electric-soft underline"
          >
            Ask about institutional sponsorship
          </Link>
        </div>
        <SponsorPreview />

        <AudienceFigures />

        <section aria-labelledby="more" className="mt-12">
          <h2 id="more" className="text-xl font-semibold">
            Other ways to work with UKStats
          </h2>
          <p className="mt-2 text-sm text-night-muted">
            The statistics themselves stay free. These put them under your own brand or in one
            document.
          </p>
          <div className="mt-4">
            <ProductGrid only="Your own brand" from="/advertise" />
          </div>
          <div className="mt-4">
            <ProductGrid only="Reports" from="/advertise" />
          </div>
          <p className="mt-4 text-sm text-night-muted">
            Not ready to pay?{" "}
            <Link to="/embed" className="text-electric-soft underline">
              Put a free UK stats widget on your website
            </Link>
            , with a link back to UKStats.
          </p>
        </section>

        <section aria-labelledby="faq" className="mt-12">
          <h2 id="faq" className="text-xl font-semibold">
            Questions
          </h2>
          <dl className="mt-3 grid gap-4">
            {FAQ.map(([q, a]) => (
              <div key={q}>
                <dt className="font-semibold">{q}</dt>
                <dd className="mt-1 text-sm text-night-muted">{a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <h2 className="mt-12 text-xl font-semibold">The rules</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-night-muted">
          {RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>

        <h2 id="enquire" className="mt-12 scroll-mt-20 text-xl font-semibold">
          Something bigger? Enquire
        </h2>
        {state === "sent" ? (
          <p className="mt-3 rounded-md border border-fresh/40 bg-fresh/10 p-4 text-sm">
            Thanks — we'll be in touch.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              Your name
              <input name="name" required maxLength={200} className={field} />
            </label>
            <label className="text-sm">
              Email
              <input name="email" type="email" required maxLength={320} className={field} />
            </label>
            <label className="text-sm">
              Organisation
              <input name="company" required maxLength={200} className={field} />
            </label>
            <label className="text-sm">
              Website
              <input name="website" type="url" maxLength={500} className={field} />
            </label>
            <label className="text-sm sm:col-span-2">
              Message
              <textarea name="message" rows={4} maxLength={2000} className={field} />
            </label>
            <div className="sm:col-span-2">
              <button
                disabled={state === "sending"}
                className="rounded-md bg-electric px-4 py-2 text-sm font-medium text-night disabled:opacity-60"
              >
                {state === "sending" ? "Sending…" : "Send enquiry"}
              </button>
              {state === "error" && (
                <span className="ml-3 text-sm text-overdue">Couldn't send — please try again.</span>
              )}
            </div>
          </form>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
