import { Link } from "@tanstack/react-router";
import { ExternalLink, Newspaper } from "lucide-react";
import { FEATURED_STORY } from "@/lib/featured-story.data";
import { fmtDate } from "@/lib/uk-stats";
import petitionThumbnail from "@/assets/parliament-petition-official.png.asset.json";

/** Main story — verbatim headline/standfirst, credited to the publisher. Not an official statistic. */
export function FeaturedStory() {
  const s = FEATURED_STORY;
  if (!s) return null;
  return (
    <section aria-label="Main story" className="mt-8">
      <article className="rounded-2xl border-4 border-primary bg-card p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-onair-readable px-3 py-1 text-xs font-black uppercase tracking-widest text-desk-fg"><Newspaper className="size-4" />Main story</span>
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{s.kind}</span>
        </div>
        <h2 className="mt-4 text-2xl font-black leading-tight sm:text-3xl">“{s.headline}”</h2>
        <p className="mt-2 text-base text-muted-foreground">“{s.standfirst}”</p>
        <p className="mt-3 font-mono text-xs text-muted-foreground">Source: <strong className="text-foreground">{s.publisher}</strong> · {fmtDate(s.published)}</p>
        {s.petition && <div className="mt-5 flex flex-wrap items-center gap-4 border-y border-border py-4">
          <a href={s.petition.source} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-ring">
            <img src={petitionThumbnail.url} alt="Petitions — UK Parliament and UK Government" width={768} height={768} loading="lazy" className="size-32 rounded-md object-contain sm:size-40" />
          </a>
          <div className="min-w-0 flex-1 basis-48">
            <p className="font-mono text-3xl font-bold text-foreground sm:text-4xl">{s.petition.signatures.toLocaleString("en-GB")}</p>
            <p className="text-sm font-semibold">people have signed</p>
            <p className="mt-2 text-xs text-muted-foreground">Source: <a href={s.petition.source} target="_blank" rel="noopener noreferrer" className="underline">UK Parliament petition</a></p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">Checked {fmtDate(s.petition.checkedAt)} · 12:21 GMT</p>
            <p className="mt-1 text-xs text-muted-foreground">Dated count — open the petition for the latest total.</p>
          </div>
        </div>}
        <div className="mt-5 flex flex-wrap gap-2">
          {s.actionUrl && s.actionLabel && <a href={s.actionUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">{s.actionLabel} <ExternalLink className="size-4" /></a>}
          <a href={s.url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2.5 text-sm font-bold ${s.actionUrl ? "border border-border" : "bg-primary text-primary-foreground"}`}>{s.sourceLabel} <ExternalLink className="size-4" /></a>
          <Link to="/restore-britain" search={{ kind: "all", q: "", page: 1 }} className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2.5 text-sm font-bold">About Restore Britain</Link>
        </div>
      </article>
    </section>
  );
}
