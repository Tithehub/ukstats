import { Link, useRouterState } from "@tanstack/react-router";
import { XIcon } from "@/components/layout/XIcon";
import { AtSign, Github, Rss } from "lucide-react";
import { GoLink } from "@/components/v2/V2Links";
import { FOOTER_COLUMNS } from "@/lib/v2-nav";
import { SOCIAL_PROFILES } from "@/lib/social-profiles";
import { SponsorStrip } from "@/components/SponsorStrip";
import { SponsorBanner } from "@/components/sponsor/SponsorBanner";
import { FOOTER_LINE } from "@/lib/brand";
import { noSponsorPage } from "@/lib/partisan-pages";

const PROFILE_ICONS = { x: XIcon, bluesky: AtSign, mastodon: AtSign } as const;

export function SiteFooter({ fetchedAt }: { fetchedAt?: string | number | null }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Sponsors are never shown on partisan or political pages, so none is presented as backing a side.
  const partisan = noSponsorPage(pathname);
  // The home page shows the banner under the hero instead, so the footer stays single-banner there.
  return (
    <footer className="border-t border-night-line/60 bg-night-panel/40">
      {pathname !== "/" && !partisan ? <SponsorBanner /> : null}
      <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-x-6 gap-y-10 px-4 py-10 sm:gap-x-8 sm:px-6 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="col-span-2 lg:col-span-1">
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
        {FOOTER_COLUMNS.map((c) => (
          <nav key={c.name} aria-label={c.name}>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-night-muted">
              {c.name}
            </p>
            <ul className="mt-3 text-[13px]">
              {c.links.map((l) => (
                <li key={l.to}>
                  <GoLink
                    item={l}
                    className="inline-flex min-h-9 items-center rounded-md text-night-muted hover:text-electric-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric"
                  />
                </li>
              ))}
            </ul>
          </nav>
        ))}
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
          <Link to="/terms" className="hover:text-electric-soft">
            Terms &amp; Conditions
          </Link>
          <Link to="/privacy" className="hover:text-electric-soft">
            Privacy
          </Link>
          <Link to="/cookies" className="hover:text-electric-soft">
            Cookies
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
