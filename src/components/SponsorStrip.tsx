import { countSponsorClick } from "@/components/sponsor/sponsor-counts";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { readPaymentsEnvironment } from "@/lib/payments-env";
import {
  sponsorKind,
  sponsorLabel,
  visibleSponsors,
  type SponsorVisibilityRow,
} from "@/lib/sponsor-visibility";

/** Clearly-labelled sponsor line. Never render inside figure cards, embeds, widgets or share images. */
export function SponsorStrip({ placement = "footer" }: { placement?: string }) {
  const [sponsors, setSponsors] = useState<SponsorVisibilityRow[]>([]);
  useEffect(() => {
    // This strip sits in the footer of every page: a missing payments token
    // must leave the invitation showing, never break the page.
    let environment: string;
    try {
      const currentEnvironment = readPaymentsEnvironment();
      if (!currentEnvironment) return;
      environment = currentEnvironment;
    } catch {
      return;
    }
    supabase
      .from("sponsors")
      .select("id,name,url,tagline,approved,active,paid,environment,starts_at,ends_at,kind")
      .eq("placement", placement)
      .order("plan", { ascending: true, nullsFirst: false })
      .then(({ data }) => setSponsors(visibleSponsors(data ?? [], environment)));
  }, [placement]);

  const paying = sponsors.filter((s) => sponsorKind(s) === "paying");
  const others = sponsors.filter((s) => sponsorKind(s) !== "paying");
  const link = (s: SponsorVisibilityRow) => (
    <a
      key={s.id}
      href={s.url}
      target="_blank"
      rel="sponsored noopener noreferrer"
      className="hover:text-electric-soft"
      onClick={() => {
        countSponsorClick(s.id, "strip");
        window.__lovableEvents?.track?.("project.sponsor_click", {
          place: "strip",
          label: sponsorLabel(s),
        });
      }}
    >
      {s.name}
      {s.tagline ? ` — ${s.tagline}` : ""}
    </a>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-night-muted">
      <span className="uppercase tracking-[0.18em]">Supported by</span>
      {paying.length === 0 ? (
        <Link to="/advertise" className="hover:text-electric-soft">
          Your organisation? Sponsor UKStats
        </Link>
      ) : (
        paying.map(link)
      )}
      {/* Entries with no payment behind them are never called sponsors. */}
      {[...new Set(others.map((s) => sponsorLabel(s)))].map((label) => (
        <span key={label} className="contents">
          <span aria-hidden="true">·</span>
          <span className="uppercase tracking-[0.18em]">{label}</span>
          {others.filter((s) => sponsorLabel(s) === label).map(link)}
        </span>
      ))}
      <span aria-hidden="true">·</span>
      <span>Sponsors never see or influence figures</span>
    </div>
  );
}
