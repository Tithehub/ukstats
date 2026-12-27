import { Link, useRouterState } from "@tanstack/react-router";
import { XIcon } from "@/components/layout/XIcon";
import {
  AtSign,
  Bot,
  Github,
  Newspaper,
  CalendarDays,
  Building2,
  FileText,
  LayoutGrid,
  LifeBuoy,
  LogIn,
  Plug,
  PlusCircle,
  Rss,
  Table2,
} from "lucide-react";
import { SOCIAL_PROFILES } from "@/lib/social-profiles";
import { SponsorStrip } from "@/components/SponsorStrip";
import { SponsorBanner } from "@/components/sponsor/SponsorBanner";
import { FOOTER_LINE } from "@/lib/brand";
import { noSponsorPage } from "@/lib/partisan-pages";

const PROFILE_ICONS = { x: XIcon, bluesky: AtSign, mastodon: AtSign } as const;

const COLUMNS = [
  {
    name: "Data",
    links: [
      { to: "/register", label: "Full register", icon: Table2 },
      { to: "/maps", label: "Heat maps", icon: Building2 },
      { to: "/regions", label: "Regional dashboards", icon: Building2 },
      { to: "/live/energy", label: "LIVE — Energy", icon: Rss },
      { to: "/live/energy/prices", label: "Energy prices & bills", icon: Rss },
      { to: "/calendar", label: "Release calendar", icon: CalendarDays },
      { to: "/embed", label: "Free widgets for your website", icon: LayoutGrid },
      { to: "/widget", label: "Widget builder", icon: LayoutGrid },
      { to: "/daily", label: "Daily statement", icon: CalendarDays },
      { to: "/scandals", label: "Scandals — official records", icon: FileText },
    ],
  },
  {
    name: "Insights",
    links: [
      { to: "/create", label: "Create a live page", icon: PlusCircle },
      { to: "/my-pages", label: "My pages", icon: FileText },
      { to: "/outreach", label: "Outreach queue", icon: Bot },
      { to: "/connections", label: "Connect your socials", icon: Plug },
      { to: "/support", label: "Support UKStats", icon: LifeBuoy },
      { to: "/advertise", label: "Sponsor UKStats", icon: LifeBuoy },
      { to: "/sponsors", label: "Our sponsors", icon: LifeBuoy },
      { to: "/business-directory", label: "Business directory", icon: LifeBuoy },
      { to: "/rent", label: "Rent UKStats for your brand", icon: LifeBuoy },
      { to: "/licensing", label: "Licensing for organisations", icon: LifeBuoy },
      { to: "/bespoke", label: "Bespoke work", icon: LifeBuoy },
      { to: "/editorial-standards", label: "Editorial standards", icon: FileText },
      { to: "/business-model", label: "How UKStats is funded", icon: FileText },
      { to: "/press", label: "Press kit", icon: Newspaper },
      { to: "/coverage", label: "Media coverage", icon: Newspaper },
      { to: "/api-docs", label: "Open data API", icon: Newspaper },
      { to: "/auth", label: "Sign in", icon: LogIn },
    ],
  },
] as const;

export function SiteFooter({ fetchedAt }: { fetchedAt?: string | number | null }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Sponsors are never shown on partisan or political pages, so none is presented as backing a side.
  const partisan = noSponsorPage(pathname);
  // The home page shows the banner under the hero instead, so the footer stays single-banner there.
  return (
    <footer className="border-t border-night-line/60 bg-night-panel/40">
      {pathname !== "/" && !partisan ? <SponsorBanner /> : null}
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="text-base font-semibold">
            UK<span className="text-electric">Stats</span>
          </p>
          <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-night-muted text-pretty">
            {FOOTER_LINE} Not a government service. Nothing on this site is estimated, modelled or
            interpolated.
          </p>
          <a
            href="/feed.xml"
            className="mt-3 flex w-fit min-h-9 items-center gap-1.5 rounded-md text-[13px] text-night-muted hover:text-electric-soft"
          >
            <Rss className="size-4" aria-hidden="true" />
            New figures feed
          </a>
          <a
            href="https://github.com/Tithehub/ukstats"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex w-fit min-h-9 items-center gap-1.5 rounded-md text-[13px] text-night-muted hover:text-electric-soft"
          >
            <Github className="size-4" aria-hidden="true" />
            Open source on GitHub
          </a>
          {SOCIAL_PROFILES.map((p) => {
            const Icon = PROFILE_ICONS[p.key];
            return (
              <a
                key={p.key}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 flex w-fit min-h-9 items-center gap-1.5 rounded-md text-[13px] text-night-muted hover:text-electric-soft"
              >
                <Icon className="size-4" aria-hidden="true" />
                {p.label} <span className="font-mono text-[12px]">{p.handle}</span>
              </a>
            );
          })}
        </div>
        {COLUMNS.map((c) => (
          <div key={c.name}>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-night-muted">
              {c.name}
            </p>
            <ul className="mt-3 space-y-1 text-[13px]">
              {c.links.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="inline-flex min-h-9 items-center gap-2 rounded-md text-night-muted hover:text-electric-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric"
                  >
                    <l.icon className="size-4 shrink-0 opacity-70" aria-hidden="true" />
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-night-muted">
            Sources
          </p>
          <ul className="mt-3 space-y-2 text-[13px] text-night-muted">
            <li>ONS · Home Office</li>
            <li>Police.uk · HM Land Registry</li>
            <li>MOD · MI5 / JTAC · Met Office</li>
          </ul>
        </div>
      </div>
      {partisan ? null : (
        <div className="border-t border-night-line/50">
          <div className="mx-auto max-w-[1280px] px-4 py-3 sm:px-6">
            <SponsorStrip />
          </div>
        </div>
      )}
      <div className="border-t border-night-line/50">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] text-night-muted sm:px-6">
          <span>Every figure sourced · nothing estimated</span>
          <Link to="/about" className="hover:text-electric-soft">
            About UKStats
          </Link>
          <Link to="/terms" className="hover:text-electric-soft">
            Terms &amp; Conditions
          </Link>
          <Link to="/privacy" className="hover:text-electric-soft">
            Privacy
          </Link>
          <Link to="/cookies" className="hover:text-electric-soft">
            Cookies
          </Link>
          <Link to="/contact" className="hover:text-electric-soft">
            Contact
          </Link>
          <Link
            to="/restore-britain"
            search={{ kind: "all", q: "", page: 1 }}
            className="hover:text-electric-soft"
          >
            Founder&apos;s Dedication
          </Link>
          {fetchedAt ? (
            <span>
              Last pull {new Date(fetchedAt).toLocaleString("en-GB", { timeZone: "Europe/London" })}
            </span>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
