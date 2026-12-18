import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, Maximize, Minimize, Pause, Play, X, ZoomIn, ZoomOut } from "lucide-react";
import stillWide from "@/assets/westminster-bridge-still-wide.webp.asset.json";
import stillTall from "@/assets/westminster-bridge-still-tall.webp.asset.json";
import { statsQuery } from "@/lib/broadcast-queries";
import { londonQuery } from "@/lib/london/london.functions";
import { DEFAULT_STRIP, LANDMARKS, statLines } from "@/lib/london/markers";
import { londonClock } from "@/lib/london/sun";
import { KIND_LABEL } from "@/lib/london/weather";
import { fmtDate } from "@/lib/uk-stats";
import { V2Menu } from "@/components/v2/V2Menu";
import { useFullscreen } from "@/components/v2/view-hooks";
import { Pano360, type PanoHandle, type PanoPin } from "./Pano360";

const glass = "border border-night-line/50 bg-night/75 text-night-fg";
const control = `${glass} inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-medium hover:bg-night/90 focus-visible:outline-2 focus-visible:outline-electric`;
const photoPage = "https://commons.wikimedia.org/wiki/File:Westminster_Bridge_panosphere_20250522.jpg";

// Markers sit on places that are really in the photograph (bearing and elevation from the bridge); each opens figures the register already holds.
const PINS: readonly PanoPin[] = [
  { id: "westminster", label: "Parliament", yaw: 43, pitch: 12 },
  { id: "big-ben", label: "Big Ben", yaw: 85.3, pitch: 12 },
  { id: "thames", label: "River Thames", yaw: 12, pitch: -11 },
  { id: "london-eye", label: "London Eye", yaw: -163, pitch: 10 },
];

/** Homepage candidate: a real 360° photograph taken on Westminster Bridge that the visitor stands inside. No map service, tiles or generated architecture. */
export function LondonPhotoHome() {
  const { data: stats } = useQuery(statsQuery);
  const { data: london } = useQuery(londonQuery);
  const [now, setNow] = useState<Date | null>(null);
  const [hidden, setHidden] = useState(false);
  const [showCards, setShowCards] = useState(true);
  const [motion, setMotion] = useState(false);
  const [pin, setPin] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const pano = useRef<PanoHandle>(null);
  const { can, on, toggle } = useFullscreen();
  useEffect(() => {
    setMotion(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    // On a short or narrow screen the figures start folded away so the place itself is seen first.
    setShowCards(window.innerHeight >= 820 && window.innerWidth >= 900);
  }, []);
  const choose = (id: string) => {
    const p = PINS.find((x) => x.id === id);
    if (p) pano.current?.lookAt(p.yaw, p.pitch + 4);
    setPin(id);
  };
  useEffect(() => {
    if (!pin) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setPin(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [pin]);
  const place = LANDMARKS.find((l) => l.id === pin) ?? null;
  const placeStats = useMemo(() => (place ? statLines(place.metricIds, stats?.metrics ?? []) : []), [place, stats]);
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
    <main ref={root} id="main-content" className="london-photo-home relative isolate flex h-dvh min-h-[560px] flex-col overflow-hidden bg-night text-night-fg" data-london="panorama">
      <div className="absolute inset-0 -z-20">
        <picture>
          <source media="(orientation: portrait)" srcSet={stillTall.url} />
          <img src={stillWide.url} alt="Photograph from Westminster Bridge of the Palace of Westminster and Big Ben across the River Thames at sunset" width={2560} height={1440} fetchPriority="high" className="absolute size-full object-cover" />
        </picture>
        <Pano360 ref={pano} motion={motion} pins={PINS} showPins={!hidden} active={pin} onPin={(id) => (pin === id ? setPin(null) : choose(id))} />
        <div className="london-photo-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      </div>
      <header className={`london-photo-top london-photo-ui flex min-h-20 items-center justify-between gap-3 px-5 sm:px-10 ${hidden ? "invisible" : ""}`}>
        <Link to="/" className="text-xl font-bold tracking-tight" aria-label="UKStats home">UK<span className="text-electric-soft">Stats</span></Link>
        <nav aria-label="Primary" className="flex items-center gap-2 text-sm">
          <Link to="/register" className="hidden rounded-full px-3 py-3 hover:bg-night/50 sm:block">Statistics</Link>
          <Link to="/calendar" className="hidden rounded-full px-3 py-3 hover:bg-night/50 md:block">Release calendar</Link>
          <Link to="/" className="hidden rounded-full px-3 py-3 hover:bg-night/50 sm:block">Live stream</Link>
          <V2Menu className={control} label="Menu" />
        </nav>
      </header>
      <div className={`london-photo-ui relative mx-5 flex justify-start sm:mx-10 lg:justify-end ${hidden ? "invisible" : ""}`}>
        <aside aria-label="London time and weather" className="london-photo-top font-mono text-[11px] lg:text-right">
          <span className="text-fresh">●</span> London · <span data-london-clock>{clock?.text ?? "--:--"}</span> {clock?.zone ?? ""}
          {w ? ` · ${Math.round(w.tempC)}°C · ${KIND_LABEL[w.kind]}` : " · Weather unavailable"}
          <span className="block pt-1 text-[9px] text-night-fg/75">{weather?.state === "held" && w ? `Last reading ${fmtDate(w.fetchedAt)}` : "Weather: MET Norway · photograph is not live"}</span>
          <span className="block pt-1 text-[10px] text-night-fg/90">Drag to look all the way round · pinch or scroll to zoom</span>
        </aside>
      </div>
      <nav aria-label="Look at" className={`london-photo-ui mx-5 mt-3 flex flex-wrap gap-2 sm:mx-10 lg:justify-end ${hidden ? "invisible" : ""}`}>
        {PINS.map((p) => <button key={p.id} type="button" onClick={() => choose(p.id)} aria-pressed={pin === p.id} className={`${control} aria-pressed:border-electric-soft aria-pressed:text-electric-soft`}>{p.label}</button>)}
      </nav>
      <div className="pointer-events-none min-h-0 flex-1" />
      <section className={`london-photo-intro london-photo-ui px-5 sm:px-10 ${hidden ? "invisible" : ""}`}>
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-electric-soft">Official UK statistics · sourced, dated, scheduled</p>
        <h1 className="mt-3 text-balance text-5xl font-bold leading-[0.98] tracking-[-0.045em] sm:text-6xl xl:text-7xl">Britain, in numbers.</h1>
        <p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-night-fg/85">Every official UK statistic, with its source, age and next release.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/register" className="inline-flex min-h-12 items-center gap-4 rounded-full bg-night-fg px-6 text-sm font-semibold text-night hover:bg-electric-soft">Explore the stats <ArrowRight className="size-4" aria-hidden="true" /></Link>
          <Link to="/" className={`${control} min-h-12 px-5 text-sm`}><span className="size-2 rounded-full bg-onair" aria-hidden="true" /> Watch the live stream</Link>
        </div>
      </section>
      <footer className={`london-photo-ui relative px-5 pb-5 sm:px-10 ${hidden ? "invisible" : ""}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-night-fg/80">National indicators · official sources</h2>
          <button className={`${control}`} onClick={() => setShowCards(!showCards)} aria-expanded={showCards}>{showCards ? "Minimise figures" : "Show figures"}</button>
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
          <p className="max-w-lg font-mono text-[9px] leading-relaxed text-night-fg/70">360° photograph from Westminster Bridge, 22 May 2025 · <a href={photoPage} target="_blank" rel="noreferrer" className="underline">Domob</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" className="underline">CC BY-SA 4.0</a> · resized. Not a live camera.</p>
        </div>
      </footer>
      {place && !hidden ? (
        <aside aria-label={`${place.name} figures`} className="fixed inset-x-4 bottom-20 z-30 max-h-[60dvh] overflow-y-auto rounded-xl border border-night-line/60 bg-night/95 p-4 text-night-fg sm:absolute sm:inset-x-auto sm:bottom-auto sm:right-10 sm:top-56 sm:w-80" data-testid="london-place">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight">{place.name}</h2>
              <p className="font-mono text-[10px] uppercase tracking-wide text-electric-soft">{place.topic}</p>
            </div>
            <button type="button" className="-mr-2 -mt-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-night/60" aria-label="Close" onClick={() => setPin(null)}><X className="size-4" /></button>
          </div>
          {placeStats.length ? <ul className="mt-2 divide-y divide-night-line/50">
            {placeStats.map((s) => <li key={s.id} className="py-2">
              <Link to="/explained/$metricId" params={{ metricId: s.id }} className="block hover:text-electric-soft">
                <p className="text-[11px] text-night-muted">{s.title}</p>
                <p className="font-mono text-xl font-semibold tracking-tight">{s.value}</p>
                <p className="font-mono text-[10px] text-night-muted">{s.period ?? "Reference period not published"} · {s.source}</p>
              </Link>
            </li>)}
          </ul> : <p className="mt-3 text-sm text-night-muted">No published figure is available for this place right now.</p>}
          {place.section.to === "/live/$section"
            ? <Link to="/live/$section" params={{ section: place.section.section }} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline">{place.section.label} <ArrowRight className="size-4" aria-hidden="true" /></Link>
            : <Link to={place.section.to} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline">{place.section.label} <ArrowRight className="size-4" aria-hidden="true" /></Link>}
        </aside>
      ) : null}
      <div className="fixed bottom-4 right-4 z-30 flex gap-2">
        <button type="button" className={`${control} size-11 px-0`} aria-label={motion ? "Pause motion" : "Play motion"} onClick={() => setMotion(!motion)}>{motion ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
        <button type="button" className={`${control} size-11 px-0 disabled:opacity-40`} aria-label="Zoom out" onClick={() => pano.current?.zoomBy(1.3)}><ZoomOut className="size-4" /></button>
        <button type="button" className={`${control} size-11 px-0 disabled:opacity-40`} aria-label="Zoom in" onClick={() => pano.current?.zoomBy(0.77)}><ZoomIn className="size-4" /></button>
        {can ? <button type="button" className={`${control} size-11 px-0`} aria-label={on ? "Exit full screen" : "Full screen"} onClick={toggle}>{on ? <Minimize className="size-4" /> : <Maximize className="size-4" />}</button> : null}
        <button type="button" className={`${control} size-11 px-0`} aria-label={hidden ? "Show interface" : "Enjoy the view"} onClick={() => setHidden(!hidden)}>{hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</button>
      </div>
    </main>
  );
}