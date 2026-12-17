import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, Maximize, Minimize } from "lucide-react";
import photoLarge from "@/assets/westminster-dusk-5120.webp.asset.json";
import photoMedium from "@/assets/westminster-dusk-2560.webp.asset.json";
import photoTall from "@/assets/westminster-dusk-tall.webp.asset.json";
import { statsQuery } from "@/lib/broadcast-queries";
import { londonQuery } from "@/lib/london/london.functions";
import { DEFAULT_STRIP, statLines } from "@/lib/london/markers";
import { londonClock } from "@/lib/london/sun";
import { KIND_LABEL } from "@/lib/london/weather";
import { fmtDate } from "@/lib/uk-stats";
import { V2Menu } from "@/components/v2/V2Menu";
import { useFullscreen } from "@/components/v2/view-hooks";

const glass = "border border-night-line/50 bg-night/75 text-night-fg";
const control = `${glass} inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-medium hover:bg-night/90 focus-visible:outline-2 focus-visible:outline-electric`;
const photoPage = "https://commons.wikimedia.org/wiki/File:Palace_of_Westminster_and_Elizabeth_Tower_at_night_20250522.jpg";

/** Photograph-first candidate. No city engine, tiles, camera downloads or generated architecture. */
export function LondonPhotoHome() {
  const { data: stats } = useQuery(statsQuery);
  const { data: london } = useQuery(londonQuery);
  const [now, setNow] = useState<Date | null>(null);
  const [hidden, setHidden] = useState(false);
  const [showCards, setShowCards] = useState(true);
  const { can, on, toggle } = useFullscreen();
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const cards = useMemo(() => statLines(DEFAULT_STRIP.slice(0, 5), stats?.metrics ?? []), [stats]);
  const clock = now ? londonClock(now) : null;
  const weather = london?.weather;
  const w = weather?.weather;
  return (
    <main id="main-content" className="london-photo-home relative isolate min-h-dvh overflow-hidden bg-night text-night-fg" data-london="photograph">
      <div className="london-photo-stage absolute inset-x-0 top-0 -z-20">
        <picture>
          <source media="(max-width: 600px)" srcSet={photoTall.url} />
          <img src={photoMedium.url} srcSet={`${photoMedium.url} 2560w, ${photoLarge.url} 5120w`} sizes="max(100vw, 220vh)" alt="Photograph of the Palace of Westminster, Elizabeth Tower and Westminster Bridge across the River Thames at dusk" width={5120} height={2258} fetchPriority="high" className="london-photo-image absolute size-full object-cover" />
        </picture>
        <div className="london-photo-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      </div>
      <header className={`london-photo-top flex min-h-20 items-center justify-between gap-3 px-5 sm:px-10 ${hidden ? "invisible" : ""}`}>
        <Link to="/" className="text-xl font-bold tracking-tight" aria-label="UKStats home">UK<span className="text-electric-soft">Stats</span></Link>
        <nav aria-label="Primary" className="flex items-center gap-2 text-sm">
          <Link to="/register" className="hidden rounded-full px-3 py-3 hover:bg-night/50 sm:block">Statistics</Link>
          <Link to="/calendar" className="hidden rounded-full px-3 py-3 hover:bg-night/50 md:block">Release calendar</Link>
          <Link to="/" className="hidden rounded-full px-3 py-3 hover:bg-night/50 sm:block">Live stream</Link>
          <V2Menu className={control} label="Menu" />
        </nav>
      </header>
      <div className={`relative mx-5 mt-4 flex justify-start sm:mx-10 lg:justify-end ${hidden ? "invisible" : ""}`}>
        <aside aria-label="London time and weather" className="london-photo-top font-mono text-[11px] lg:text-right">
          <span className="text-fresh">●</span> London · <span data-london-clock>{clock?.text ?? "--:--"}</span> {clock?.zone ?? ""}
          {w ? ` · ${Math.round(w.tempC)}°C · ${KIND_LABEL[w.kind]}` : " · Weather unavailable"}
          <span className="block pt-1 text-[9px] text-night-muted">{weather?.state === "held" && w ? `Last reading ${fmtDate(w.fetchedAt)}` : "Weather: MET Norway · photograph is not live"}</span>
        </aside>
      </div>
      <section className={`london-photo-intro px-5 sm:px-10 ${hidden ? "invisible" : ""}`}>
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-electric-soft">Official UK statistics · sourced, dated, scheduled</p>
        <h1 className="mt-3 text-balance text-5xl font-bold leading-[0.98] tracking-[-0.045em] sm:text-6xl xl:text-7xl">Britain, in numbers.</h1>
        <p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-night-fg/85">Every official UK statistic, with its source, age and next release.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/register" className="inline-flex min-h-12 items-center gap-4 rounded-full bg-night-fg px-6 text-sm font-semibold text-night hover:bg-electric-soft">Explore the stats <ArrowRight className="size-4" aria-hidden="true" /></Link>
          <Link to="/" className={`${control} min-h-12 px-5 text-sm`}><span className="size-2 rounded-full bg-onair" aria-hidden="true" /> Watch the live stream</Link>
        </div>
      </section>
      <footer className={`relative px-5 pb-5 sm:px-10 ${hidden ? "invisible" : ""}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-night-fg/80">National indicators · official sources</h2>
          <button className="min-h-11 rounded-full px-3 text-xs hover:bg-night/50" onClick={() => setShowCards(!showCards)} aria-expanded={showCards}>{showCards ? "Minimise figures" : "Show figures"}</button>
        </div>
        {showCards ? <ul className="london-photo-cards flex snap-x gap-3 overflow-x-auto pb-3">
          {cards.map((s) => <li key={s.id} className="min-w-0 shrink-0 snap-start">
            <Link to="/explained/$metricId" params={{ metricId: s.id }} className={`${glass} block h-full rounded-xl p-3 transition-colors hover:bg-night/85 focus-visible:outline-2 focus-visible:outline-electric`}>
              <p className="truncate font-mono text-[10px] uppercase tracking-wide text-night-muted">{s.title}</p>
              <p className="my-1 font-mono text-2xl font-semibold tracking-tight">{s.value}</p>
              <p className="text-[11px] text-night-muted">{s.period ?? "Reference period not published"}</p>
              <div className="mt-2 border-t border-night-line/60 pt-2 font-mono text-[10px] leading-relaxed text-night-muted">
                <p className="truncate text-electric-soft">{s.source}</p>
                <p>Published: {s.asOf ? fmtDate(s.asOf) : "Not published"}</p>
                <p>Next: {s.nextDue ? fmtDate(s.nextDue) : "Not announced"}</p>
                {s.note ? <p>{s.note}</p> : null}
              </div>
            </Link>
          </li>)}
        </ul> : null}
        {!cards.length && showCards ? <p className="py-4 text-sm text-night-muted">Published figures are currently unavailable. <Link to="/register" className="underline">Open the register</Link>.</p> : null}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-lg font-mono text-[9px] leading-relaxed text-night-fg/70">Photograph: Palace of Westminster, 22 May 2025 · <a href={photoPage} target="_blank" rel="noreferrer" className="underline">Domob</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" className="underline">CC BY-SA 4.0</a> · resized and cropped. Not a live camera.</p>
        </div>
      </footer>
      <div className="fixed bottom-4 right-4 z-30 flex gap-2">
        {can ? <button type="button" className={`${control} size-11 px-0`} aria-label={on ? "Exit full screen" : "Full screen"} onClick={toggle}>{on ? <Minimize className="size-4" /> : <Maximize className="size-4" />}</button> : null}
        <button type="button" className={`${control} size-11 px-0`} aria-label={hidden ? "Show interface" : "Enjoy the photograph"} onClick={() => setHidden(!hidden)}>{hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</button>
      </div>
    </main>
  );
}