import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

const URL = "https://ukstats.co.uk/privacy";
const TITLE = "Privacy policy — UKStats";
const DESC =
  "What UKStats stores about visitors and account holders, why, who else is involved, and how to ask for your details to be corrected or removed.";
/** Shown on the page; change it whenever the wording below changes. */
const UPDATED = "27 December 2026";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { property: "og:image", content: "https://ukstats.co.uk/og/ukstats-live.jpg" },
      { name: "twitter:image", content: "https://ukstats.co.uk/og/ukstats-live.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: PrivacyPage,
});

/** Each section states only what the site does today. Add to it in the same change as any feature that stores something new about a person. */
const SECTIONS: { h: string; p: string[] }[] = [
  {
    h: "Looking at the statistics",
    p: [
      "You can read every figure on UKStats without an account and without giving us any details.",
      "Like most websites, the service that hosts UKStats records visits to its pages and clicks on them so we can see which pages are used. We do not place advertising trackers on the site.",
    ],
  },
  {
    h: "Things kept on your own device",
    p: [
      "Your browser keeps a few settings so the site behaves the way you left it: light or dark theme, whether presenter sound is on, how you arranged the globe panels, popups you have dismissed, your best scores in the practice games and, if you sign in, the session that keeps you signed in. These stay on your device; clearing your browser's site data removes them.",
    ],
  },
  {
    h: "If you create an account",
    p: [
      "We store the email address you sign in with, the display name and picture you choose, and whether you have agreed to appear on leaderboards. You appear on a leaderboard only if you switch that on, and you can switch it off again on your profile page.",
      "If you play the games while signed in, we store your scores. If you build your own live pages or connect your social accounts, we store what is needed to show or run them.",
    ],
  },
  {
    h: "If you ask for updates or send us a message",
    p: [
      '"Email me when this figure updates" stores your email address, the page and the date you asked.',
      "The contact form stores your name (if given), email address, the topic and your message so we can reply.",
      "A quote request for licensing, bespoke work or the data feed stores your name, work email address, organisation, website (if given) and what you asked for, and sends the same details by email to the owner of UKStats so we can reply.",
    ],
  },
  {
    h: "If you buy something or become a sponsor",
    p: [
      "Payments for reports, sponsorship and Rent UKStats are taken by Stripe. Your card details go to Stripe and never reach UKStats; we keep a record of what was bought, its status and the email address used.",
      "Sponsors and rental customers also give us the business details, links and pictures they want shown. Those are published only after approval.",
    ],
  },
  {
    h: "Other services involved",
    p: [
      "UKStats runs on hosted website, database and sign-in services, which hold the details above on our behalf. Stripe handles payments. Some pages show YouTube videos; pressing play on one loads it from YouTube, which then applies its own privacy terms. Links to official publishers and other sites take you to services we do not control.",
      "We do not sell personal details to anyone.",
    ],
  },
  {
    h: "Your choices",
    p: [
      'UK data-protection law gives you the right to ask what we hold about you, to have it corrected or deleted, to object to how it is used and to receive a copy. To do any of these, or to stop figure-update emails, use the contact page and choose "Privacy or my data", or email ukstatsglobal@gmail.com.',
      "If you are unhappy with how a request is handled, you can complain to the Information Commissioner's Office (ico.org.uk).",
    ],
  },
  {
    h: "Changes to this page",
    p: [
      "When what we store changes, this page is updated and the date at the top changes with it.",
    ],
  },
];

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-[820px] px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-night-muted">
          Privacy
        </p>
        <h1 className="mt-2 text-3xl font-bold text-balance sm:text-4xl">Privacy policy</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated {UPDATED}</p>
        <p className="mt-6 text-lg leading-relaxed">
          UKStats publishes official statistics and asks for as little about you as it can. This
          page says what is stored, when, and how to have it changed or removed.
        </p>
        {SECTIONS.map((s) => (
          <section key={s.h} className="mt-8">
            <h2 className="text-xl font-semibold">{s.h}</h2>
            {s.p.map((t) => (
              <p key={t} className="mt-3 leading-relaxed">
                {t}
              </p>
            ))}
          </section>
        ))}
        <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6 text-sm">
          <li>
            <Link to="/cookies" className="inline-flex min-h-9 items-center underline">
              Cookies and saved settings
            </Link>
          </li>
          <li>
            <Link to="/contact" className="inline-flex min-h-9 items-center underline">
              Contact UKStats
            </Link>
          </li>
          <li>
            <Link to="/terms" className="inline-flex min-h-9 items-center underline">
              Terms &amp; Conditions
            </Link>
          </li>
          <li>
            <Link to="/about" className="inline-flex min-h-9 items-center underline">
              About UKStats
            </Link>
          </li>
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
