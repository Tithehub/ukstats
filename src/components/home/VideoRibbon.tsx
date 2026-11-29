import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Pause, Play } from "lucide-react";
import { videoFeedQuery } from "@/lib/video-feed.functions";
import { ago, filterFeed, type FeedItem } from "@/lib/video-feed";

const MAX_ITEMS = 20;

function Item({ v, now, hidden }: { v: FeedItem; now: Date | null; hidden?: boolean }) {
  return (
    <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer noopener" aria-hidden={hidden || undefined} tabIndex={hidden ? -1 : undefined}
      className="flex w-72 shrink-0 gap-2 rounded-md border border-background/25 bg-background/10 p-1.5 text-background transition hover:border-background">
      <span className="relative shrink-0">
        <img src={v.thumb} alt="" width={128} height={72} loading="lazy" referrerPolicy="no-referrer" className="h-[72px] w-32 rounded bg-background/20 object-cover" />
        {v.live && <span className="absolute left-1 top-1 rounded bg-overdue px-1 font-mono text-[10px] font-bold text-white">LIVE</span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-3 text-[13px] font-medium leading-snug">{v.title}</span>
        <span className="mt-0.5 block truncate text-[11px] text-background/75">{v.channel}{now ? ` · ${ago(v.published, now)}` : ""}</span>
      </span>
    </a>
  );
}

/** Scrolling strip of the newest videos from the verified channels. Media only: titles verbatim, never figures or warnings. */
export function VideoRibbon({ country }: { country?: string | undefined }) {
  const { data: feed } = useQuery(videoFeedQuery(false));
  // Read after mount: the server cannot know the visitor's clock or motion setting.
  const [now, setNow] = useState<Date | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setNow(new Date());
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const { list, local } = useMemo(() => {
    if (!feed?.connected || !now) return { list: [] as FeedItem[], local: false };
    const mine = country ? filterFeed(feed.items, { country }, now) : [];
    return mine.length ? { list: mine.slice(0, MAX_ITEMS), local: true } : { list: filterFeed(feed.items, {}, now).slice(0, MAX_ITEMS), local: false };
  }, [feed, country, now]);
  if (!list.length) return null;

  return (
    <section aria-label="Latest videos" className="mt-4 rounded-lg border border-foreground bg-foreground p-2 text-background">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-sm font-semibold">Latest videos <span className="font-normal text-background/75">· {local && country ? <span className="capitalize">{country} · </span> : null}media, not official</span></p>
        <span className="flex items-center gap-3">
          <button type="button" onClick={() => setPlaying((p) => !p)} className="inline-flex min-h-8 items-center gap-1 rounded border border-background/40 px-2 text-xs hover:border-background">
            {playing ? <Pause className="size-3" /> : <Play className="size-3" />}{playing ? "Pause scrolling" : "Play scrolling"}
          </button>
          <Link to="/globe" search={{ c: local && country ? country : "", ind: "none", official: true, acled: true, feed: "live" }} className="text-sm text-background underline">See all on the globe</Link>
        </span>
      </div>
      <div className="video-ribbon overflow-x-auto">
        <div className={`video-ribbon-track flex w-max gap-2 ${playing ? "" : "is-paused"}`}>
          {list.map((v) => <Item key={v.id} v={v} now={now} />)}
          {playing && list.map((v) => <Item key={v.id + "-2"} v={v} now={now} hidden />)}
        </div>
      </div>
      <p className="mt-1 px-1 text-[11px] text-background/75">Newest uploads from YouTube-verified channels, titles exactly as published. UKStats does not verify their claims.</p>
    </section>
  );
}
