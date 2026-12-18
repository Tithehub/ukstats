import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CONTACT_EMAIL } from "@/lib/brand";

const URL = "https://ukstats.co.uk/cookies";
const TITLE = "Cookies and saved settings — UKStats";
const DESC =
  "The cookies UKStats sets, the settings kept on your own device, what each is for and how to remove them. No advertising cookies.";
/** The date the live site was last read in a browser to confirm the lists below. Re-read and change it whenever something new is stored. */
const CHECKED = "13 December 2026";

export const Route = createFileRoute("/cookies")({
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
  component: CookiesPage,
});

/** Cookies found in a browser reading of the live site. Add a row only after seeing the cookie set. */
const COOKIES: [name: string, setBy: string, purpose: string, lasts: string][] = [
  [
    "__cf_bm",
    "The network that delivers the site (Cloudflare)",
    "Helps tell ordinary visitors from automated traffic so the site stays available. Needed for the site to work.",
    "About 30 minutes",
  ],
  [
    "__dpl",
    "The service that hosts UKStats",
    "Keeps your browser on one version of the site while a new version is being published, so pages do not break mid-visit. Needed for the site to work.",
    "About one day",
  ],
];

/** Settings the site keeps in the browser's own storage. Each row names what the code saves and when. */
const SAVED: [what: string, when: string][] = [
  ["Light or dark theme", "When you change the theme"],
  ["Presenter sound on or off", "When you switch sound on or off on the live broadcast"],
  [
    "Your recent searches in the menu",
    "When you search from the control centre; kept on your device only and never sent to us",
  ],
  [
    "How you arranged the globe panels and news screens",
    "When you fold, move or add panels on the globe",
  ],
  [
    "Notices you have dismissed (install prompt, follow prompt)",
    "When you close them, so they are not shown again",
  ],
  ["Your best scores and music choice in the games", "When you play"],
  ["The name you chose in live chat, and a racing pick", "When you use those pages"],
  ["Your sign-in session", "Only if you sign in; removed when you sign out"],
  ["Scroll position on pages you have visited", "During a visit; cleared when the tab closes"],
];

function CookiesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-[820px] px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-night-muted">
          Cookies
        </p>
        <h1 className="mt-2 text-3xl font-bold text-balance sm:text-4xl">
          Cookies and saved settings
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Checked against the live site on {CHECKED}
        </p>
        <p className="mt-6 text-lg leading-relaxed">
          UKStats uses very few cookies and none for advertising. This page lists what we found when
          we read the live site in a browser, and the settings the site keeps on your own device.
        </p>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">Cookies set when you visit</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Cookie
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Set by
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    What it is for
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Lasts
                  </th>
                </tr>
              </thead>
              <tbody>
                {COOKIES.map(([n, by, why, lasts]) => (
                  <tr key={n} className="border-b border-border align-top">
                    <th scope="row" className="py-2 pr-3 font-mono font-normal">
                      {n}
                    </th>
                    <td className="py-2 pr-3">{by}</td>
                    <td className="py-2 pr-3">{why}</td>
                    <td className="py-2">{lasts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 leading-relaxed">
            We found no advertising, social-media or cross-site tracking cookies.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">Settings kept on your device</h2>
          <p className="mt-3 leading-relaxed">
            These are not cookies. Your browser stores them for this site only, so the site behaves
            the way you left it.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {SAVED.map(([what, when]) => (
              <li key={what}>
                <span className="font-medium">{what}.</span> {when}.
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">How visits are counted</h2>
          <p className="mt-3 leading-relaxed">
            The service that hosts UKStats records page visits, clicks and how long a page stays
            open, so we can see which pages are used and report honest audience figures to sponsors.
            A visit is a single browser session, not a person; we do not follow you from one visit
            to the next or across other websites.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">Other services</h2>
          <p className="mt-3 leading-relaxed">
            If you pay for something, the payment form is provided by Stripe, which sets its own
            cookies to prevent fraud. Some pages include YouTube videos; playing one loads it from
            YouTube, which may set its own cookies. Those services apply their own cookie policies.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">Removing them</h2>
          <p className="mt-3 leading-relaxed">
            Clearing this site's data in your browser settings removes every cookie and saved
            setting listed here. The site still works afterwards; your settings simply return to
            their defaults. Questions:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>

        <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6 text-sm">
          <li>
            <Link to="/privacy" className="inline-flex min-h-9 items-center underline">
              Privacy policy
            </Link>
          </li>
          <li>
            <Link to="/terms" className="inline-flex min-h-9 items-center underline">
              Terms &amp; Conditions
            </Link>
          </li>
          <li>
            <Link to="/contact" className="inline-flex min-h-9 items-center underline">
              Contact UKStats
            </Link>
          </li>
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
