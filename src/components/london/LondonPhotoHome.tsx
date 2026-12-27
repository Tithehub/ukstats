import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  MapPin,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import stillWide from "@/assets/westminster-bridge-still-wide.webp.asset.json";
import stillTall from "@/assets/westminster-bridge-still-tall.webp.asset.json";
import { statsQuery } from "@/lib/broadcast-queries";
import { londonQuery } from "@/lib/london/london.functions";
import { DEFAULT_SETTINGS } from "@/lib/london/settings";
import { LANDMARKS, statLines } from "@/lib/london/markers";
import { londonClock } from "@/lib/london/sun";
import { KIND_LABEL } from "@/lib/london/weather";
import { fmtDate } from "@/lib/uk-stats";
import { InlineDataError } from "@/components/layout/PageFeedback";
import { V2Menu } from "@/components/v2/V2Menu";
import { useFullscreen } from "@/components/v2/view-hooks";
import { HomeNewsRibbon } from "./HomeNewsRibbon";
import { HomeBroadcastPreview } from "./HomeBroadcastPreview";
import { Pano360, type PanoHandle, type PanoPin } from "./Pano360";

const control =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-night-line/60 bg-night/85 px-3 text-xs font-medium text-night-fg transition-colors hover:bg-night focus-visible:outline-2 focus-visible:outline-electric disabled:opacity-40";
const photoPage =
  "https://commons.wikimedia.org/wiki/File:Westminster_Bridge_panosphere_20250522.jpg";

// Real bearings and elevations in the Westminster Bridge photograph; figures always come from the register.
const PINS: readonly PanoPin[] = [
  { id: "westminster", label: "Parliament", yaw: 43, pitch: 12 },
  { id: "big-ben", label: "Big Ben", yaw: 85.3, pitch: 12 },
  { id: "thames", label: "River Thames", yaw: 12, pitch: -11 },
  { id: "london-eye", label: "London Eye", yaw: -163, pitch: 10 },
];

/** UK homepage: official figures in front of a real 360° Westminster Bridge photograph. */
export function LondonPhotoHome() {
  const {
    data: stats,
    isError: statsError,
    isFetching: statsFetching,
    refetch: refetchStats,
  } = useQuery(statsQuery);
  const {
    data: london,
    isError: londonError,
    isFetching: londonFetching,
    refetch: refetchLondon,
  } = useQuery(londonQuery);
  const settings = london?.settings ?? DEFAULT_SETTINGS;
  const [now, setNow] = useState<Date | null>(null);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [motionChoice, setMotionChoice] = useState<boolean | null>(null);
  const [pin, setPin] = useState<string | null>(null);
  const [placesOpen, setPlacesOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const pano = useRef<PanoHandle>(null);
  const figures = useRef<HTMLUListElement>(null);
  const placesRoot = useRef<HTMLDivElement>(null);
  const placesButton = useRef<HTMLButtonElement>(null);
  const closePlaceButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const { can, on, toggle } = useFullscreen();

  const availablePins = useMemo(
    () => PINS.filter((p) => settings.landmarks[p.id] !== false),
    [settings.landmarks],
  );
  const cards = useMemo(
    () => statLines(settings.strip.slice(0, 5), stats?.metrics ?? []),
    [settings.strip, stats],
  );
  const place =
    LANDMARKS.find((item) => item.id === pin && availablePins.some((p) => p.id === item.id)) ??
    null;
  const placeStats = useMemo(
    () => (place ? statLines(place.metricIds, stats?.metrics ?? []) : []),
    [place, stats],
  );
  const motion = motionChoice ?? (settings.idle && settings.motion > 0 && !reducedMotion);
  const clock = now ? londonClock(now) : null;
  const weather = london?.weather;
  const w = weather?.weather;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (pin && !place) setPin(null);
  }, [pin, place]);

  useEffect(() => {
    if (pin) closePlaceButton.current?.focus();
  }, [pin]);

  useEffect(() => {
    if (!placesOpen) return;
    placesRoot.current?.querySelector<HTMLButtonElement>("[data-place-choice]")?.focus();
    const outside = (event: PointerEvent) => {
      if (!placesRoot.current?.contains(event.target as Node)) setPlacesOpen(false);
    };
    window.addEventListener("pointerdown", outside);
    return () => window.removeEventListener("pointerdown", outside);
  }, [placesOpen]);

  useEffect(() => {
    if (!pin && !placesOpen) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (placesOpen) {
        setPlacesOpen(false);
        placesButton.current?.focus();
      } else {
        setPin(null);
        requestAnimationFrame(() => returnFocus.current?.focus());
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [pin, placesOpen]);

  const choose = (id: string, trigger?: HTMLElement) => {
    const p = availablePins.find((item) => item.id === id);
    if (!p) return;
    returnFocus.current = trigger ?? placesButton.current;
    pano.current?.lookAt(p.yaw, p.pitch + 4);
    setPlacesOpen(false);
    setPin(id);
  };
  const closePlace = () => {
    setPin(null);
    requestAnimationFrame(() => returnFocus.current?.focus());
  };
  const scrollFigures = (direction: number) => {
    const list = figures.current;
    if (!list) return;
    list.scrollBy({
      left: direction * Math.max(220, list.clientWidth * 0.82),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };
  const enjoyView = () => {
    setPin(null);
    setPlacesOpen(false);
    setHidden(true);
  };

  return (
    <main
      ref={root}
      id="main-content"
      className="london-photo-home relative isolate flex h-dvh min-h-[640px] flex-col overflow-x-hidden overflow-y-auto bg-night text-night-fg"
      data-london="panorama"
    >
      <div className="fixed inset-0 -z-20">
        <picture>
          <source media="(orientation: portrait)" srcSet={stillTall.url} />
          <img
            src={stillWide.url}
            alt="Photograph from Westminster Bridge of the Palace of Westminster and Big Ben across the River Thames at sunset"
            width={2560}
            height={1440}
            fetchPriority="high"
            className="absolute size-full object-cover"
          />
        </picture>
        <Pano360
          ref={pano}
          motion={motion}
          pins={availablePins.filter((p) => p.id !== "big-ben")}
          showPins={!hidden}
          active={pin}
          onPin={(id, element) => choose(id, element)}
        />
        <div
          className="london-photo-fade pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
      </div>

      <header
        data-london-protected
        className={`london-photo-ui relative z-20 flex min-h-16 shrink-0 items-center justify-between gap-3 px-4 sm:min-h-20 sm:px-8 ${hidden ? "invisible" : ""}`}
      >
        <Link
          to="/"
          className="london-photo-brand text-xl font-bold tracking-tight"
          aria-label="UKStats home"
        >
          UK<span className="text-electric-soft">Stats</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-1 text-sm sm:gap-2">
          <Link
            to="/register"
            className="hidden min-h-11 items-center rounded-md px-3 hover:bg-night/60 sm:inline-flex"
          >
            Statistics
          </Link>
          <Link
            to="/calendar"
            className="hidden min-h-11 items-center rounded-md px-3 hover:bg-night/60 md:inline-flex"
          >
            Release calendar
          </Link>
          <Link
            to="/broadcast"
            className="hidden min-h-11 items-center rounded-md px-3 hover:bg-night/60 sm:inline-flex"
          >
            Live stream
          </Link>
          <V2Menu className={control} label="Menu" overBroadcast={false} />
        </nav>
      </header>

      <div className={hidden ? "hidden" : "contents"}>
        <HomeNewsRibbon active={!hidden} />
      </div>

      <section
        className={`london-photo-ui london-photo-intro relative z-10 flex min-h-max shrink-0 flex-1 flex-col justify-center px-4 py-3 sm:px-8 ${hidden ? "invisible" : ""}`}
        aria-labelledby="london-title"
      >
        <div className="london-news-layout flex flex-col items-start justify-between gap-6">
          <div data-london-protected className="max-w-2xl">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-electric-soft">
              Official UK statistics · sourced, dated, scheduled
            </p>
            <h1
              id="london-title"
              className="mt-3 max-w-xl text-balance text-4xl font-bold leading-[0.98] tracking-[-0.04em] sm:text-5xl xl:text-6xl"
            >
              {settings.heroTitle}
            </h1>
            <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-night-fg/90 sm:text-base">
              {settings.heroText}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                to="/register"
                className="inline-flex min-h-11 items-center gap-3 rounded-md bg-night-fg px-5 text-sm font-semibold text-night transition-colors hover:bg-electric-soft focus-visible:outline-2 focus-visible:outline-electric"
              >
                Explore the stats <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link to="/broadcast" className={`${control} min-h-11 px-4 text-sm`}>
                <span className="size-2 rounded-full bg-onair" aria-hidden="true" /> Watch the live
                stream
              </Link>
            </div>
          </div>
          <div className="london-news-side w-full shrink-0">
            <HomeBroadcastPreview active={!hidden} />
            <aside
              data-london-protected
              aria-label="London time and weather"
              className="london-photo-status mt-3 hidden font-mono text-[11px] leading-relaxed md:block"
            >
              <p>
                <span className="text-fresh">●</span> London ·{" "}
                <span data-london-clock>{clock?.text ?? "--:--"}</span> {clock?.zone ?? ""}
              </p>
              <p className="mt-1">
                {w ? `${Math.round(w.tempC)}°C · ${KIND_LABEL[w.kind]}` : "Weather unavailable"}
              </p>
              <p className="mt-2 text-[9px] text-night-fg/75">
                {weather?.state === "held" && w
                  ? `Last reading ${fmtDate(w.fetchedAt)}`
                  : "Weather: MET Norway"}
                <br />
                Photograph is not live.
              </p>
              {londonError || weather?.state === "unavailable" ? (
                <button
                  type="button"
                  className="mt-2 min-h-11 text-[10px] text-electric-soft underline"
                  disabled={londonFetching}
                  onClick={() => void refetchLondon()}
                >
                  {londonFetching ? "Checking weather…" : "Retry weather"}
                </button>
              ) : null}
            </aside>
          </div>
        </div>
        <p className="mt-3 font-mono text-[10px] text-night-fg/80 md:hidden">
          <span className="text-fresh">●</span> London · {clock?.text ?? "--:--"}{" "}
          {clock?.zone ?? ""} ·{" "}
          {w ? `${Math.round(w.tempC)}°C · ${KIND_LABEL[w.kind]}` : "Weather unavailable"}
        </p>
      </section>

      <div
        data-london-protected
        className={`london-photo-ui relative z-30 shrink-0 px-4 pb-2 sm:px-8 ${hidden ? "invisible" : ""}`}
      >
        <div
          className="london-view-toolbar relative flex items-center justify-end gap-1 pb-1"
          aria-label="Panorama viewing controls"
        >
          <div ref={placesRoot} className="relative shrink-0">
            <button
              ref={placesButton}
              type="button"
              className={control}
              aria-label="Places"
              aria-expanded={placesOpen}
              aria-controls="london-places"
              disabled={!availablePins.length}
              onClick={() => setPlacesOpen(!placesOpen)}
            >
              <MapPin className="size-4" aria-hidden="true" />{" "}
              <span className="hidden sm:inline">Places</span>
            </button>
            {placesOpen ? (
              <div
                id="london-places"
                role="group"
                aria-label="Look at a London place"
                className="pointer-events-auto absolute bottom-full left-0 right-auto sm:left-auto sm:right-0 z-40 mb-2 w-56 rounded-lg border border-night-line/60 bg-night/95 p-2 shadow-2xl"
              >
                {availablePins.map((p) => (
                  <button
                    key={p.id}
                    data-place-choice
                    type="button"
                    aria-pressed={pin === p.id}
                    onClick={() => choose(p.id, placesButton.current ?? undefined)}
                    className="flex min-h-11 w-full items-center justify-between rounded-md px-3 text-left text-sm hover:bg-night-line/40 aria-pressed:text-electric-soft"
                  >
                    {p.label}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className={`${control} size-11 px-0`}
            aria-label="Reset view"
            title="Reset view"
            onClick={() => {
              setPin(null);
              pano.current?.reset();
            }}
          >
            <RotateCcw className="size-4" />
          </button>
          <button
            type="button"
            className={`${control} size-11 px-0`}
            aria-label="Zoom out"
            onClick={() => pano.current?.zoomBy(1.3)}
          >
            <ZoomOut className="size-4" />
          </button>
          <button
            type="button"
            className={`${control} size-11 px-0`}
            aria-label="Zoom in"
            onClick={() => pano.current?.zoomBy(0.77)}
          >
            <ZoomIn className="size-4" />
          </button>
          <button
            type="button"
            className={`${control} size-11 px-0`}
            aria-label={motion ? "Pause motion" : "Play motion"}
            onClick={() => setMotionChoice(!motion)}
          >
            {motion ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          {can ? (
            <button
              type="button"
              className={`${control} size-11 px-0`}
              aria-label={on ? "Exit full screen" : "Full screen"}
              onClick={toggle}
            >
              {on ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
            </button>
          ) : null}
          <button type="button" className={control} aria-label="Enjoy view" onClick={enjoyView}>
            <EyeOff className="size-4" aria-hidden="true" />{" "}
            <span className="hidden sm:inline">Enjoy view</span>
          </button>
        </div>
      </div>

      <section
        data-london-protected
        aria-labelledby="national-briefing"
        className={`london-photo-ui london-briefing relative z-20 shrink-0 px-4 pb-3 sm:px-8 ${hidden ? "invisible" : ""}`}
      >
        <div className="mb-2 flex min-h-11 items-center justify-between gap-3 border-t border-night-line/60 pt-2">
          <div className="min-w-0">
            <h2
              id="national-briefing"
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.17em]"
            >
              National briefing
            </h2>
            <p className="hidden font-mono text-[9px] text-night-fg/70 sm:block">
              Official sources · published figures
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className={`${control} london-briefing-scroll-button size-11 px-0`}
              aria-label="Previous figures"
              onClick={() => scrollFigures(-1)}
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              className={`${control} london-briefing-scroll-button size-11 px-0`}
              aria-label="Next figures"
              onClick={() => scrollFigures(1)}
            >
              <ChevronRight className="size-4" />
            </button>
            <Link
              to="/register"
              className="ml-1 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-xs font-semibold text-electric-soft hover:bg-night/60"
            >
              Explore all <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        {statsError ? (
          <InlineDataError
            inverse
            message="National figures couldn’t load. The London scene is still available."
            pending={statsFetching}
            onRetry={() => void refetchStats()}
          />
        ) : cards.length ? (
          <ul
            ref={figures}
            className="london-briefing-list flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2"
            aria-label="National indicators"
          >
            {cards.map((s) => (
              <li key={s.id} className="min-w-0 shrink-0 snap-start">
                <Link
                  to="/explained/$metricId"
                  params={{ metricId: s.id }}
                  className="group flex h-full min-h-[164px] flex-col rounded-lg border border-night-line/60 bg-night/85 p-3 transition-colors hover:bg-night focus-visible:outline-2 focus-visible:outline-electric"
                >
                  <p className="line-clamp-2 min-h-8 font-mono text-[10px] uppercase leading-4 tracking-wide text-night-muted">
                    {s.title}
                  </p>
                  <p className="mt-1 font-mono text-[clamp(1.4rem,2vw,2rem)] font-semibold leading-tight tracking-tight">
                    {s.value}
                  </p>
                  <p className="mt-1 text-[11px] text-night-fg/80">
                    {s.period ?? "Reference period not published"}
                  </p>
                  {s.change ? (
                    <p className="mt-1 text-[11px] text-electric-soft">{s.change}</p>
                  ) : null}
                  <div className="mt-auto border-t border-night-line/60 pt-2 font-mono text-[9px] leading-relaxed text-night-muted">
                    <p className="truncate text-electric-soft">{s.source}</p>
                    <p>Published: {s.asOf ? fmtDate(s.asOf) : "Not published"}</p>
                    <p>Next: {s.nextDue ? fmtDate(s.nextDue) : "Not announced"}</p>
                    {s.note ? <p className="mt-1 text-night-fg/80">{s.note}</p> : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <InlineDataError
            inverse
            message="Published national figures are currently unavailable."
            pending={statsFetching}
            onRetry={() => void refetchStats()}
          />
        )}
        <div className="flex items-center justify-between gap-3">
          <p className="max-w-2xl font-mono text-[8px] leading-relaxed text-night-fg/70 sm:text-[9px]">
            360° photograph from Westminster Bridge, 22 May 2025 ·{" "}
            <a href={photoPage} target="_blank" rel="noreferrer" className="underline">
              Domob
            </a>{" "}
            ·{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              CC BY-SA 4.0
            </a>{" "}
            · resized. Not a live camera.
          </p>
          <p className="hidden shrink-0 font-mono text-[9px] text-night-fg/70 lg:block">
            Drag to look around · scroll or pinch to zoom
          </p>
        </div>
      </section>

      {place && !hidden ? (
        <aside
          aria-label={`${place.name} figures`}
          className="absolute inset-x-4 top-20 z-40 max-h-[52dvh] overflow-y-auto rounded-lg border border-night-line/60 bg-night/95 p-4 text-night-fg shadow-2xl sm:inset-x-auto sm:right-8 sm:w-80"
          data-testid="london-place"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight">{place.name}</h2>
              <p className="font-mono text-[10px] uppercase tracking-wide text-electric-soft">
                {place.topic}
              </p>
            </div>
            <button
              ref={closePlaceButton}
              type="button"
              className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-night-line/40 focus-visible:outline-2 focus-visible:outline-electric"
              aria-label={`Close ${place.name} figures`}
              onClick={closePlace}
            >
              <X className="size-4" />
            </button>
          </div>
          {placeStats.length ? (
            <ul className="mt-2 divide-y divide-night-line/50">
              {placeStats.map((s) => (
                <li key={s.id} className="py-2">
                  <Link
                    to="/explained/$metricId"
                    params={{ metricId: s.id }}
                    className="block hover:text-electric-soft"
                  >
                    <p className="text-[11px] text-night-muted">{s.title}</p>
                    <p className="font-mono text-xl font-semibold tracking-tight">{s.value}</p>
                    <p className="font-mono text-[10px] text-night-muted">
                      {s.period ?? "Reference period not published"} · {s.source}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-night-muted">
              No published figure is available for this place right now.
            </p>
          )}
          {place.section.to === "/live/$section" ? (
            <Link
              to="/live/$section"
              params={{ section: place.section.section }}
              className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline"
            >
              {place.section.label} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : (
            <Link
              to={place.section.to}
              className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline"
            >
              {place.section.label} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </aside>
      ) : null}

      {hidden ? (
        <button
          type="button"
          className={`${control} fixed bottom-4 right-4 z-50`}
          onClick={() => setHidden(false)}
        >
          <Eye className="size-4" aria-hidden="true" /> Show interface
        </button>
      ) : null}
    </main>
  );
}
