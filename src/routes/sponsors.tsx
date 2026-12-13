import { getSponsorBannerBoard } from "@/lib/banner.functions";
import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { getStripeEnvironment } from "@/lib/stripe";
import { KIND_SECTIONS, sponsorKind, sponsorLabel, visibleSponsors, type SponsorVisibilityRow } from "@/lib/sponsor-visibility";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/button";


export const Route = createFileRoute("/sponsors")({
  head: () => ({
    meta: [
      { title: "Our sponsors — UKStats" },
      { name: "description", content: "The businesses and people who keep UKStats free, open and ad-free. Sponsors never see or influence figures." },
      { property: "og:title", content: "Our sponsors — UKStats" },
      { property: "og:description", content: "Every business and supporter keeping UKStats' official statistics free." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ukstats.co.uk/sponsors" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://ukstats.co.uk/sponsors" }],
  }),
  component: SponsorsPage,
});

type Row = SponsorVisibilityRow & { region: string | null; regions: string[] | null; plan: string | null; logo_link?: string | null };

function SponsorsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    let env: string;
    try { env = getStripeEnvironment(); } catch { setRows([]); return; }
    getSponsorBannerBoard({ data: { environment: env } })
      .then((r) => setRows(visibleSponsors(r.sponsors as Row[], env)))
      .catch(() => setRows([]));
  }, []);

  // Grouped by what each entry is, so a founder's venture is never read as an independent paying sponsor.
  const ordered = KIND_SECTIONS.map((sec) => ({ ...sec, list: (rows ?? []).filter((r) => sponsorKind(r) === sec.kind) })).filter((sec) => sec.list.length);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-electric">Who appears on UKStats</p>
        <h1 className="mt-2 text-3xl font-semibold">Sponsors and founder's ventures</h1>
        <Button asChild variant="outline" className="mt-4"><Link to="/sponsor-dashboard">Manage my sponsorship</Link></Button>
        <Button asChild variant="outline" className="ml-2 mt-4"><Link to="/business-directory">Business directory</Link></Button>
        <p className="mt-3 max-w-2xl text-night-muted">
          Paying sponsors and supporters keep UKStats free and open. Founder's ventures, connected companies and entries listed by UKStats are shown separately and are not independent paying sponsors. Nobody listed here sees or influences any figure.
        </p>
        

        {rows === null ? (
          <p className="mt-8 text-night-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="mt-8">No entries yet. <Link to="/advertise" className="text-electric-soft underline">Be the first</Link>.</p>
        ) : (
          ordered.map(({ kind, title, about, list }) => (
            <section key={kind} className="mt-10">
              <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-night-muted">{title}</h2>
              <p className="mt-1 max-w-2xl text-sm text-night-muted">{about}</p>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((s) => (
                  <li key={s.id} className="rounded-md border border-night-line bg-night-panel/60 p-4">
                    <a href={s.url} target="_blank" rel="sponsored noopener noreferrer" className="hover:text-electric-soft">
                      {s.logo_link ? <img src={s.logo_link} alt={`${s.name} logo`} width={64} height={64} loading="lazy" className="mb-2 size-16 rounded bg-background object-contain p-1" /> : null}
                      <p className="font-semibold">{s.name}</p>
                      {s.tagline ? <p className="mt-1 text-sm text-night-muted">{s.tagline}</p> : null}
                      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-night-muted">{sponsorLabel(s)}</p>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        <p className="mt-12 text-sm"><Link to="/advertise" className="text-electric-soft underline">Sponsor UKStats</Link> — from £5/month.</p>
      </main>
      <SiteFooter />
    </>
  );
}
