import { useEffect, useState } from "react";
import { getSponsorBannerBoard } from "@/lib/banner.functions";
import { readPaymentsEnvironment } from "@/lib/payments-env";
import { sponsorKind, visibleSponsors, type SponsorBannerRow } from "@/lib/sponsor-visibility";

/** The founder's own businesses, read from the same approved records as the sponsors page: each with its logo, its own description and its official link, and never described as a paying sponsor. */
export function FounderPortfolio() {
  const [rows, setRows] = useState<SponsorBannerRow[] | null>(null);
  useEffect(() => {
    let env: string | null = null;
    try {
      env = readPaymentsEnvironment();
    } catch {
      /* no payments token: nothing to list */
    }
    if (!env) {
      setRows([]);
      return;
    }
    const environment = env;
    getSponsorBannerBoard({ data: { environment } })
      .then((r) =>
        setRows(
          visibleSponsors(r.sponsors, environment)
            .filter((s) => sponsorKind(s) === "founder")
            .sort((a, b) => a.name.localeCompare(b.name)),
        ),
      )
      .catch(() => setRows([]));
  }, []);
  if (!rows?.length) return null;
  return (
    <section aria-labelledby="founder-portfolio" className="mt-10 border-t border-border pt-8">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-night-muted">
        From the founder
      </p>
      <h2 id="founder-portfolio" className="mt-2 text-2xl font-semibold">
        Founder's Portfolio
      </h2>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Businesses founded or led by Marco Mead. They appear on UKStats as founder's ventures, not
        as independent paying sponsors, and have no influence on any figure.
      </p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {rows.map((s) => (
          <li key={s.id}>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="grid h-full grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-xl border border-border bg-card p-4 hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {s.logo_link ? (
                <img
                  src={s.logo_link}
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                  className="size-14 shrink-0 rounded-lg bg-background object-contain p-1"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted text-lg font-semibold"
                >
                  {s.name.slice(0, 1)}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate font-semibold">{s.name}</span>
                {s.tagline ? (
                  <span className="mt-0.5 block text-sm text-muted-foreground">{s.tagline}</span>
                ) : null}
                <span className="mt-1 block truncate font-mono text-[11px] text-muted-foreground">
                  {new URL(s.url).hostname.replace(/^www\./, "")}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
