import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Pause, Play } from "lucide-react";
import { newsReportsQuery } from "@/lib/news-reports.functions";
import { articleUrl, homepageHeadlines, newsHeld } from "@/lib/home-live-news";
import { tickerLabel } from "@/lib/stream-ticker";
import { fmtDate } from "@/lib/uk-stats";

export function HomeNewsRibbon({ active }: { active: boolean }) {
  const query = useQuery(newsReportsQuery(active));
  const items = useMemo(() => homepageHeadlines(query.data?.items ?? []), [query.data]);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!motion.matches);
    sync(); motion.addEventListener("change", sync);
    const timer = setInterval(() => setNow(Date.now()), 1000);
    setNow(Date.now());
    return () => { motion.removeEventListener("change", sync); clearInterval(timer); };
  }, []);
  useEffect(() => {
    if (!active || !playing || items.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), 8000);
    return () => clearInterval(timer);
  }, [active, playing, items.length]);
  const item = items[index % Math.max(1, items.length)];
  const held = !!query.data && (query.isError || newsHeld(query.data.fetchedAt, now));
  const label = !held && now ? tickerLabel(items, now) : "Latest updates";
  const button = "inline-flex size-11 shrink-0 items-center justify-center rounded-sm hover:bg-night/20 focus-visible:outline-2 focus-visible:outline-night-fg";
  return <section data-london-protected aria-label="Latest news" className="london-news-ribbon relative z-20 shrink-0 border-y border-destructive/70 bg-destructive text-destructive-foreground">
    <div className="mx-auto flex min-h-14 items-center gap-2 px-4 sm:gap-4 sm:px-8">
      <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider sm:text-xs">{label}</span>
      <div className="min-w-0 flex-1 border-l border-current/30 pl-3">
        {item ? <a key={item.id} href={articleUrl(item.link) ?? undefined} target="_blank" rel="noopener noreferrer" className="london-headline block py-2 focus-visible:outline-2 focus-visible:outline-night-fg">
          <span className="line-clamp-3 text-xs sm:line-clamp-2 font-semibold leading-relaxed sm:text-sm">{item.title}</span>
          <span className="block truncate font-mono text-[9px] opacity-90">{item.official ? "Police notice" : "News"} · {item.publisher} · {fmtDate(item.published)}{held && query.data ? ` · Saved updates — checked ${fmtDate(query.data.fetchedAt)}` : ""}</span>
        </a> : <p className="py-2 text-xs">{query.isPending ? "Loading publisher headlines…" : "News updates unavailable"}{!query.isPending ? <button type="button" className="ml-2 min-h-11 underline" onClick={() => void query.refetch()}>Retry news</button> : null}</p>}
      </div>
      {items.length > 1 ? <div className="flex shrink-0 items-center">
        <button type="button" className={button} aria-label={playing ? "Pause news headlines" : "Play news headlines"} onClick={() => setPlaying(!playing)}>{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
        <button type="button" className={button} aria-label="Next news headline" onClick={() => { setPlaying(false); setIndex((i) => (i + 1) % items.length); }}><ChevronRight className="size-4" /></button>
      </div> : null}
    </div>
  </section>;
}
