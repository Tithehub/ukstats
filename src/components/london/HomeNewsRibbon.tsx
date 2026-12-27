import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Pause, Play } from "lucide-react";
import { newsReportsQuery } from "@/lib/news-reports.functions";
import { articleUrl, homepageHeadlines, newsHeld } from "@/lib/home-live-news";
import { tickerLabel } from "@/lib/stream-ticker";
import { fmtDate } from "@/lib/uk-stats";
import { Link } from "@tanstack/react-router";
import { PNC_PATH, PNC_PUBLISHED, pncHeadlines } from "@/lib/pnc-nationality";

/** Official figures UKStats holds itself: always available, linked to their own page, never mixed into publisher headlines. */
const FIGURES = pncHeadlines();

export function HomeNewsRibbon({ active }: { active: boolean }) {
  const query = useQuery(newsReportsQuery(active));
  const items = useMemo(() => homepageHeadlines(query.data?.items ?? []), [query.data]);
  const viewport = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!motion.matches);
    const frame = requestAnimationFrame(sync);
    motion.addEventListener("change", sync);
    const timer = setInterval(() => setNow(Date.now()), 1000);
    setNow(Date.now());
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", sync);
      clearInterval(timer);
    };
  }, []);
  const held = !!query.data && (query.isError || newsHeld(query.data.fetchedAt, now));
  const label = !held && now ? tickerLabel(items, now) : "Latest updates";
  const button =
    "inline-flex size-9 shrink-0 items-center justify-center hover:bg-desk-fg/20 focus-visible:outline-2 focus-visible:outline-desk-fg";
  return (
    <section
      data-london-protected
      aria-label="Latest news"
      className="london-news-ribbon relative z-20 flex h-9 shrink-0 items-center overflow-hidden bg-onair-readable text-sm font-semibold text-desk-fg"
    >
      <span className="z-10 flex h-full shrink-0 items-center gap-1.5 bg-desk-fg px-3 text-[10px] font-black uppercase tracking-widest text-onair-readable sm:text-xs">
        <span aria-hidden>●</span>
        {label}
      </span>
      <div
        ref={viewport}
        className="london-news-viewport min-w-0 flex-1 overflow-x-auto"
        onFocusCapture={() => setPlaying(false)}
        onTouchStart={() => setPlaying(false)}
      >
        {items.length + FIGURES.length ? (
          <div
            className="london-news-track flex w-max"
            style={{
              animationDuration: `${Math.max(60, (items.reduce((n, item) => n + item.title.length + item.publisher.length, 0) + FIGURES.reduce((n, line) => n + line.length + 40, 0)) / 7)}s`,
              animationPlayState: active && playing ? "running" : "paused",
            }}
          >
            {[0, 1].map((copy) => (
              <div
                key={copy}
                aria-hidden={copy === 1 || undefined}
                inert={copy === 1}
                className="flex shrink-0 items-center"
              >
                {FIGURES.map((line) => (
                  <Link
                    key={line}
                    to={PNC_PATH}
                    tabIndex={copy === 1 ? -1 : undefined}
                    className="flex h-9 shrink-0 items-center gap-3 whitespace-nowrap border-r border-desk-fg/30 px-5 focus-visible:outline-2 focus-visible:outline-desk-fg"
                  >
                    <span>{line}</span>
                    <span className="font-mono text-[10px] opacity-90">
                      Official figures · published {fmtDate(PNC_PUBLISHED)}
                    </span>
                  </Link>
                ))}
                {items.map((item) => (
                  <a
                    key={item.id}
                    href={articleUrl(item.link) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={copy === 1 ? -1 : undefined}
                    className="flex h-9 shrink-0 items-center gap-3 whitespace-nowrap border-r border-desk-fg/30 px-5 focus-visible:outline-2 focus-visible:outline-desk-fg"
                  >
                    <span>{item.title}</span>
                    <span className="font-mono text-[10px] opacity-90">
                      {item.official ? "Police notice" : "News"} · {item.publisher} ·{" "}
                      {fmtDate(item.published)}
                      {held && query.data
                        ? ` · Saved updates — checked ${fmtDate(query.data.fetchedAt)}`
                        : ""}
                    </span>
                  </a>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <p className="whitespace-nowrap px-3 text-xs">
            {query.isPending ? "Loading publisher headlines…" : "News updates unavailable"}
            {!query.isPending ? (
              <button
                type="button"
                className="ml-2 min-h-9 underline"
                onClick={() => void query.refetch()}
              >
                Retry news
              </button>
            ) : null}
          </p>
        )}
      </div>
      {items.length + FIGURES.length ? (
        <div className="z-10 flex h-full shrink-0 items-center bg-onair-readable">
          <button
            type="button"
            className={button}
            aria-label={playing ? "Pause news headlines" : "Play news headlines"}
            onClick={() => {
              if (!playing && viewport.current) viewport.current.scrollLeft = 0;
              setPlaying(!playing);
            }}
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          <button
            type="button"
            className={button}
            aria-label="Next news headline"
            onClick={() => {
              setPlaying(false);
              viewport.current?.scrollBy({
                left: viewport.current.clientWidth,
                behavior: "instant",
              });
            }}
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
