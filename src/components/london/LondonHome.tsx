import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Camera, Eye, EyeOff, Gauge, MapPin, Maximize, Minimize, RotateCcw, X } from "lucide-react";
import { statsQuery } from "@/lib/broadcast-queries";
import { fmtDate } from "@/lib/uk-stats";
import { useAuth } from "@/lib/useAuth";
import { useIsAdmin } from "@/lib/useIsAdmin";
import { londonQuery } from "@/lib/london/london.functions";
import { lightingFor } from "@/lib/london/light";
import { LANDMARKS, statLines, type StatLine } from "@/lib/london/markers";
import { pickQuality, QUALITIES, QUALITY_LABEL, QUALITY_SPEC, stepDown, type Device, type Quality } from "@/lib/london/quality";
import { DEFAULT_SETTINGS } from "@/lib/london/settings";
import { instantForPhase, londonClock, PHASES, sunAt, type DayPhase } from "@/lib/london/sun";
import { VIEWS } from "@/lib/london/views";
import { KIND_LABEL, MET_ATTRIBUTION, NEUTRAL_WEATHER, previewWeather, sceneFor, WEATHER_KINDS, type WeatherKind } from "@/lib/london/weather";
import { V2Menu } from "@/components/v2/V2Menu";
import { useFullscreen } from "@/components/v2/view-hooks";
import { LondonStill } from "./LondonStill";
import { STILL_DAY, STILL_NIGHT } from "./stills";
import type { SceneHandle } from "./LondonScene";

// A stale module after a new release is retried once before the still picture takes over.
const loadScene = () =>
  import("./LondonScene").catch(() => new Promise((r) => setTimeout(r, 800)).then(() => import("./LondonScene")));
const LondonScene = lazy(loadScene);

class SceneBoundary extends Component<{ onError(reason: string): void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onError("The 3D view stopped unexpectedly.");
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function readDevice(): Device {
  let webgl2 = false,
    software = false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (gl) {
      webgl2 = true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
      software = /swiftshader|llvmpipe|software|basic render/i.test(name);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    webgl2 = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return {
    webgl2,
    software,
    cores: navigator.hardwareConcurrency || 4,
    memory: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    mobile: /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent)),
    saveData: nav.connection?.saveData === true,
  };
}

const QUALITY_KEY = "london-quality";
const glass = "border border-night-line/60 bg-night/60 text-night-fg shadow-lg backdrop-blur-md";
const round = `${glass} inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-night/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric`;
const navLink =
  "inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-night-fg/90 transition-colors hover:bg-night/60 hover:text-night-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric";

type Phase3D = { state: "off" } | { state: "loading"; share: number; label: string } | { state: "ready" } | { state: "failed"; reason: string };

export interface LondonSearch {
  view?: string;
  quality?: Quality;
  preview?: boolean;
}

export function LondonHome({ search, setView }: { search: LondonSearch; setView(id: string): void }) {
  const { data: london } = useQuery(londonQuery);
  const { data: stats } = useQuery(statsQuery);
  const settings = london?.settings ?? DEFAULT_SETTINGS;
  const { signedIn } = useAuth();
  const { isAdmin } = useIsAdmin();
  const { can: canFs, on: fs, toggle: toggleFs } = useFullscreen();

  const [device, setDevice] = useState<Device | null>(null);
  const [chosen, setChosen] = useState<Quality | null>(null);
  const [auto, setAuto] = useState<Quality | null>(null);
  const [three, setThree] = useState<Phase3D>({ state: "off" });
  const [note, setNote] = useState<string | null>(null);
  const [sceneKey, setSceneKey] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [menu, setMenu] = useState<"views" | "landmarks" | "quality" | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [bare, setBare] = useState(false);
  const [stripOpen, setStripOpen] = useState(true);
  const [phase, setPhase] = useState<DayPhase | null>(null);
  const [kind, setKind] = useState<WeatherKind | null>(null);
  const handle = useRef<SceneHandle>(null);
  const lost = useRef(0);

  useEffect(() => {
    const d = readDevice();
    setDevice(d);
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(QUALITY_KEY);
    } catch {
      saved = null;
    }
    if (QUALITIES.includes(saved as Quality)) setChosen(saved as Quality);
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onMq = () => setReduced(mq.matches);
    mq.addEventListener("change", onMq);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => {
      mq.removeEventListener("change", onMq);
      clearInterval(t);
    };
  }, []);

  // level in use: the address, then the visitor's saved choice, then the administrator's default, then the device
  const quality: Quality | null = useMemo(() => {
    if (!device) return null;
    if (!device.webgl2) return "lite";
    return auto ?? search.quality ?? chosen ?? (settings.quality === "auto" ? pickQuality(device) : settings.quality);
  }, [device, auto, search.quality, chosen, settings.quality]);
  const spec = quality && quality !== "lite" ? QUALITY_SPEC[quality] : null;

  const previewOn = (import.meta.env.DEV || isAdmin) && search.preview === true;
  const previewing = previewOn && (phase !== null || kind !== null);
  const reply = london?.weather ?? { state: "unavailable" as const, weather: null };
  const sceneWeather = useMemo(
    () => (previewOn && kind ? previewWeather(kind) : reply.weather ? sceneFor(reply.weather) : NEUTRAL_WEATHER),
    [previewOn, kind, reply.weather],
  );
  const [instant, setInstant] = useState(() => new Date());
  useEffect(() => {
    const set = () => setInstant(previewOn && phase ? instantForPhase(phase, new Date()) : new Date());
    set();
    const onVis = () => {
      if (!document.hidden) set();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [previewOn, phase]);

  const minute = now ? Math.floor(now.getTime() / 60_000) : 0;
  const light = useMemo(() => {
    if (!now) return null;
    const at = previewOn && phase ? instant : now;
    const s = sunAt(at);
    return { l: lightingFor(s.altDeg, sceneWeather, s.moonLit), phase: s.phase };
    // one reading a minute is plenty for the still picture
  }, [minute, instant, previewOn, phase, sceneWeather]);

  // 3D start-up with a time limit: the still picture is already on screen, so nothing is ever blank
  useEffect(() => {
    if (!spec) {
      setThree({ state: "off" });
      return;
    }
    setThree({ state: "loading", share: 0, label: "Starting" });
    const limit = setTimeout(
      () => setThree((s) => (s.state === "loading" ? { state: "failed", reason: "The 3D view took too long to start." } : s)),
      device?.software ? 150_000 : 35_000,
    );
    return () => clearTimeout(limit);
  }, [spec, sceneKey, device?.software]);

  const engineSettings = useMemo(
    () => ({ cameraSpeed: settings.cameraSpeed, motion: settings.motion, idle: settings.idle, effects: settings.effects }),
    [settings.cameraSpeed, settings.motion, settings.idle, settings.effects],
  );
  const landmarks = useMemo(() => LANDMARKS.filter((l) => settings.landmarks[l.id] !== false), [settings.landmarks]);
  const metrics = stats?.metrics ?? [];
  const strip = useMemo(() => statLines(settings.strip, metrics), [settings.strip, metrics]);
  const place = landmarks.find((l) => l.id === picked) ?? null;
  const placeLines = useMemo(() => (place ? statLines(place.metricIds, metrics) : []), [place, metrics]);

  const pickQualityLevel = (q: Quality | "auto") => {
    setAuto(null);
    setNote(null);
    lost.current = 0;
    try {
      if (q === "auto") localStorage.removeItem(QUALITY_KEY);
      else localStorage.setItem(QUALITY_KEY, q);
    } catch {
      /* storage unavailable */
    }
    setChosen(q === "auto" ? null : q);
    setSceneKey((k) => k + 1);
    setMenu(null);
  };
  const onProgress = useCallback((share: number, label: string) => setThree((s) => (s.state === "loading" ? { state: "loading", share, label } : s)), []);
  const onReady = useCallback(() => setThree({ state: "ready" }), []);
  const onFail = useCallback((reason: string) => setThree({ state: "failed", reason }), []);
  const onSlow = useCallback(() => {
    if (!quality) return;
    const next = stepDown(quality);
    setAuto(next);
    setNote(`Switched to ${QUALITY_LABEL[next]} for smoother motion on this device.`);
  }, [quality]);
  const onLost = useCallback(() => {
    lost.current += 1;
    if (lost.current > 2) {
      setAuto("lite");
      setNote("The graphics kept stopping on this device, so the still picture is shown.");
    } else {
      setThree({ state: "loading", share: 0, label: "Recovering the 3D view" });
      setTimeout(() => setSceneKey((k) => k + 1), 1200);
    }
  }, []);
  const noop = useCallback(() => {}, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(null);
      setPicked(null);
      setBare(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const clock = now ? londonClock(now) : null;
  const w = reply.weather;
  const show3d = !!spec && three.state !== "failed";
  const view = VIEWS.some((v) => v.id === search.view) ? (search.view as string) : settings.view;

  return (
    <main id="main-content" className="relative h-dvh min-h-[560px] w-full overflow-hidden bg-night text-night-fg" data-london={three.state} data-quality={quality ?? "pending"}>
      <LondonStill day={STILL_DAY} night={STILL_NIGHT} light={light?.l ?? null} weather={sceneWeather} motion={!reduced && settings.motion > 0} />
      {show3d && spec ? (
        <div className={`absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none ${three.state === "ready" ? "opacity-100" : "opacity-0"}`}>
          <SceneBoundary key={sceneKey} onError={onFail}>
            <Suspense fallback={null}>
              <LondonScene
                key={sceneKey}
                handle={handle}
                spec={spec}
                view={view}
                settings={engineSettings}
                instant={instant}
                weather={sceneWeather}
                landmarks={bare ? NO_LANDMARKS : landmarks}
                reducedMotion={reduced}
                onProgress={onProgress}
                onReady={onReady}
                onFail={onFail}
                onSlow={onSlow}
                onLost={onLost}
                onPick={setPicked}
                onInteract={noop}
              />
            </Suspense>
          </SceneBoundary>
        </div>
      ) : null}

      {/* legibility scrims */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-linear-to-b from-night/70 via-night/25 to-transparent" />
      <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-night/90 via-night/40 to-transparent transition-opacity duration-500 ${bare ? "opacity-0" : "opacity-100"}`} />

      <header className={`absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 transition-opacity duration-500 ${bare ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        <Link to="/" aria-label="UKStats home" className="mr-1 inline-flex min-h-11 items-center font-sans text-xl font-bold tracking-tight text-night-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric">
          <span className="mr-1.5 inline-flex items-end gap-[2px]" aria-hidden="true">
            <span className="block h-2.5 w-1 rounded-[1px] bg-electric" />
            <span className="block h-4 w-1 rounded-[1px] bg-electric" />
            <span className="block h-3 w-1 rounded-[1px] bg-electric-soft" />
          </span>
          UK<span className="text-electric-soft">Stats</span>
        </Link>
        <nav aria-label="Primary" className="ml-auto flex items-center gap-0.5">
          <Link to="/" className={navLink}>
            <span aria-hidden="true" className="mr-1.5 size-2 rounded-full bg-onair" />
            Live
          </Link>
          <Link to="/register" className={`${navLink} max-sm:hidden`}>
            Statistics
          </Link>
          <V2Menu className={navLink} label="Explore" />
          <Link to="/advertise" className={`${navLink} max-md:hidden`}>
            For Business
          </Link>
          {signedIn ? (
            <Link to="/profile" className={`${navLink} max-sm:hidden`}>
              Account
            </Link>
          ) : (
            <Link to="/auth" className={`${navLink} max-sm:hidden`}>
              Sign in
            </Link>
          )}
        </nav>
      </header>

      {/* London time and weather */}
      <aside aria-label="London time and weather" className={`absolute right-3 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] z-10 rounded-2xl px-3.5 py-2.5 sm:right-6 ${glass} transition-opacity duration-500 ${bare ? "opacity-0" : "opacity-100"}`}>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-night-muted">London</p>
        <p className="flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold tabular-nums" data-london-clock>
            {clock ? clock.text : "--:--"}
          </span>
          <span className="font-mono text-[11px] text-night-muted">{clock?.zone ?? ""}</span>
        </p>
        {previewing ? (
          <p className="mt-0.5 text-sm font-semibold text-ageing">Preview — not live conditions</p>
        ) : w ? (
          <>
            <p className="mt-0.5 text-sm" data-london-weather={reply.state}>
              {Math.round(w.tempC)}°C · {KIND_LABEL[w.kind]}
            </p>
            <p className="mt-0.5 max-w-44 font-mono text-[10px] leading-snug text-night-muted">
              {reply.state === "held" ? `Provider not answering — last reading ${londonClock(new Date(w.fetchedAt)).text}` : MET_ATTRIBUTION}
            </p>
          </>
        ) : (
          <p className="mt-0.5 text-sm text-night-muted" data-london-weather="unavailable">
            Weather unavailable
          </p>
        )}
        {light && !previewing ? <p className="mt-0.5 font-mono text-[10px] capitalize text-night-muted">{light.phase}</p> : null}
      </aside>

      {/* 3D status: the still picture stays up behind it */}
      {three.state === "loading" ? (
        <div role="status" className={`absolute left-1/2 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)] z-10 w-60 -translate-x-1/2 rounded-full px-4 py-2 ${glass}`}>
          <p className="truncate text-center font-mono text-[11px] text-night-muted">{three.label} — {Math.round(three.share * 100)}%</p>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-night-line/60">
            <div className="h-full rounded-full bg-electric transition-[width] duration-300" style={{ width: `${Math.round(three.share * 100)}%` }} />
          </div>
        </div>
      ) : null}
      {three.state === "failed" || note ? (
        <div role="status" className={`absolute left-1/2 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)] z-10 flex max-w-[min(92vw,30rem)] -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-2 text-sm ${glass}`}>
          <p>{three.state === "failed" ? `${three.reason} The still picture is shown instead.` : note}</p>
          {three.state === "failed" ? (
            <button type="button" onClick={() => setSceneKey((k) => k + 1)} className="shrink-0 rounded-full border border-electric px-3 py-1.5 font-medium text-electric hover:bg-electric hover:text-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric">
              Try 3D again
            </button>
          ) : (
            <button type="button" aria-label="Dismiss" onClick={() => setNote(null)} className="shrink-0 rounded-full p-1.5 hover:bg-night-panel">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : null}

      {/* headline, kept clear of the middle of the picture */}
      <div className={`absolute left-4 top-[calc(max(0.75rem,env(safe-area-inset-top))+4.25rem)] z-10 max-w-[min(92vw,34rem)] sm:left-8 transition-opacity duration-500 ${bare ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        <h1 className="text-balance font-sans text-4xl font-bold leading-[1.05] tracking-tight drop-shadow-lg sm:text-5xl 2xl:text-6xl">{settings.heroTitle}</h1>
        <p className="mt-2.5 max-w-md text-pretty text-sm text-night-fg/90 drop-shadow sm:text-base">{settings.heroText}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-electric px-5 text-sm font-semibold text-night transition-colors hover:bg-night-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric">
            <span aria-hidden="true" className="size-2 rounded-full bg-onair" />
            Watch UKStats Live
          </Link>
          <Link to="/register" className={`inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold ${glass} hover:bg-night/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric`}>
            Explore the Numbers
          </Link>
        </div>
      </div>

      {/* indicators */}
      <div className={`absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8 transition-opacity duration-500 ${bare ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        {strip.length ? (
          <section aria-label="National indicators">
            <div className="mb-1.5 flex items-center justify-between gap-2 pr-[13.5rem] max-md:pr-0">
              <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-night-muted">National indicators · official sources</h2>
              <button type="button" onClick={() => setStripOpen((v) => !v)} aria-expanded={stripOpen} className="rounded-full px-2.5 py-1 font-mono text-[11px] text-night-muted hover:bg-night/60 hover:text-night-fg focus-visible:outline-2 focus-visible:outline-electric">
                {stripOpen ? "Minimise" : "Show"}
              </button>
            </div>
            {stripOpen ? (
              <ul className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:-mx-8 sm:px-8 md:mr-0 md:pr-[13.5rem]">
                {strip.map((s) => (
                  <li key={s.id} className="snap-start">
                    <StatCard s={s} />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}
        <p className="font-mono text-[10px] leading-snug text-night-muted">
          Map data ©{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline hover:text-night-fg">
            OpenStreetMap contributors
          </a>{" "}
          · Weather:{" "}
          <a href="https://api.met.no/doc/License" target="_blank" rel="noreferrer" className="underline hover:text-night-fg">
            MET Norway
          </a>{" "}
          · Vehicles, boats, birds and aircraft are illustrative, not live tracking.
        </p>
      </div>

      {/* viewing controls */}
      <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-20 flex flex-col items-end gap-2 sm:right-6 max-md:bottom-auto max-md:top-[calc(max(0.75rem,env(safe-area-inset-top))+10.5rem)]">
        {menu && !bare ? (
          <div role="dialog" aria-label={menu === "views" ? "Viewpoints" : menu === "landmarks" ? "Landmarks" : "Graphics quality"} className={`w-64 rounded-2xl p-2 ${glass}`}>
            {menu === "views"
              ? VIEWS.map((v) => (
                  <MenuItem key={v.id} on={v.id === view} onClick={() => { setView(v.id); setMenu(null); }}>
                    {v.label}
                  </MenuItem>
                ))
              : null}
            {menu === "landmarks"
              ? landmarks.map((l) => (
                  <MenuItem key={l.id} on={l.id === picked} onClick={() => { setPicked(l.id); setMenu(null); }}>
                    {l.name}
                    <span className="block font-mono text-[10px] font-normal text-night-muted">{l.topic}</span>
                  </MenuItem>
                ))
              : null}
            {menu === "quality" ? (
              <>
                <MenuItem on={!chosen && !search.quality} onClick={() => pickQualityLevel("auto")}>
                  Automatic
                </MenuItem>
                {QUALITIES.map((q) => (
                  <MenuItem key={q} on={quality === q && (!!chosen || !!search.quality)} onClick={() => pickQualityLevel(q)} disabled={q !== "lite" && device?.webgl2 === false}>
                    {QUALITY_LABEL[q]}
                    <span className="block font-mono text-[10px] font-normal text-night-muted">{q === "lite" ? "Still picture, lowest demand" : q === "ultra" ? "Sharpest, full reflections" : q === "high" ? "Reflections, lighter textures" : "Simpler river and shadows"}</span>
                  </MenuItem>
                ))}
                <p className="px-3 pb-1 pt-2 font-mono text-[10px] text-night-muted">In use: {quality ? QUALITY_LABEL[quality] : "checking this device"}</p>
              </>
            ) : null}
          </div>
        ) : null}
        <div className="flex items-center gap-2 max-md:flex-col">
          {!bare ? (
            <>
              <button type="button" className={round} aria-label="Viewpoints" aria-expanded={menu === "views"} onClick={() => setMenu(menu === "views" ? null : "views")}>
                <Camera className="size-5" aria-hidden="true" />
              </button>
              <button type="button" className={round} aria-label="Landmarks" aria-expanded={menu === "landmarks"} onClick={() => setMenu(menu === "landmarks" ? null : "landmarks")}>
                <MapPin className="size-5" aria-hidden="true" />
              </button>
              <button type="button" className={round} aria-label="Reset view" onClick={() => { handle.current?.reset(); setView(settings.view); }}>
                <RotateCcw className="size-5" aria-hidden="true" />
              </button>
              <button type="button" className={round} aria-label="Graphics quality" aria-expanded={menu === "quality"} onClick={() => setMenu(menu === "quality" ? null : "quality")}>
                <Gauge className="size-5" aria-hidden="true" />
              </button>
              {canFs ? (
                <button type="button" className={round} aria-label={fs ? "Exit full screen" : "Full screen"} onClick={toggleFs}>
                  {fs ? <Minimize className="size-5" aria-hidden="true" /> : <Maximize className="size-5" aria-hidden="true" />}
                </button>
              ) : null}
            </>
          ) : null}
          <button type="button" className={round} aria-label={bare ? "Show the interface" : "Hide the interface and enjoy the view"} aria-pressed={bare} onClick={() => { setBare((v) => !v); setMenu(null); setPicked(null); }}>
            {bare ? <Eye className="size-5" aria-hidden="true" /> : <EyeOff className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* landmark statistics */}
      {place && !bare ? (
        <section aria-label={`${place.name}: ${place.topic}`} className={`absolute z-30 max-h-[72dvh] overflow-y-auto rounded-2xl p-4 ${glass} inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-auto md:right-6 md:top-28 md:w-[23rem]`} data-london-panel>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-electric-soft">Show me the numbers</p>
              <h2 className="mt-0.5 text-xl font-bold">{place.name}</h2>
              <p className="text-sm text-night-muted">{place.topic}</p>
            </div>
            <button type="button" onClick={() => setPicked(null)} aria-label="Close" className="rounded-full p-2 hover:bg-night-panel focus-visible:outline-2 focus-visible:outline-electric">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          {placeLines.length ? (
            <ul className="mt-3 space-y-3">
              {placeLines.map((s) => (
                <li key={s.id} className="border-t border-night-line/60 pt-3">
                  <p className="text-sm text-night-muted">{s.title}</p>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{s.value}</p>
                  <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 font-mono text-[11px]">
                    <Row k="Period" v={s.period ?? "Not published"} />
                    <Row k="Change" v={s.change ?? "Not published"} />
                    <Row k="A year earlier" v={s.yearAgo ?? "Not published"} />
                    <dt className="text-night-muted">Source</dt>
                    <dd className="min-w-0 truncate">
                      <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-electric">
                        {s.source}
                      </a>
                    </dd>
                    <Row k="Published" v={s.asOf ? fmtDate(s.asOf) : "Not published"} />
                    <Row k="Next release" v={s.nextDue ? fmtDate(s.nextDue) : "Not announced"} />
                  </dl>
                  {s.note ? <p className="mt-1 text-[11px] text-ageing">{s.note}</p> : null}
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <Link to="/explained/$metricId" params={{ metricId: s.id }} className="font-medium text-electric underline-offset-2 hover:underline">
                      What it means
                    </Link>
                    <Link to="/history/$metricId" params={{ metricId: s.id }} className="font-medium text-electric underline-offset-2 hover:underline">
                      History
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 border-t border-night-line/60 pt-3 text-sm text-night-muted">These figures are not available from their publishers right now. Nothing is shown in their place.</p>
          )}
          <div className="mt-4 border-t border-night-line/60 pt-3">
            {place.section.to === "/live/$section" ? (
              <Link to="/live/$section" params={{ section: place.section.section }} className="inline-flex min-h-11 items-center rounded-full bg-electric px-4 text-sm font-semibold text-night hover:bg-night-fg">
                {place.section.label}
              </Link>
            ) : (
              <Link to={place.section.to} className="inline-flex min-h-11 items-center rounded-full bg-electric px-4 text-sm font-semibold text-night hover:bg-night-fg">
                {place.section.label}
              </Link>
            )}
          </div>
        </section>
      ) : null}

      {/* labelled preview of other times and weather: administrators and local development only */}
      {previewOn ? (
        <section aria-label="Preview conditions" className={`absolute left-3 top-[19rem] z-20 w-56 rounded-2xl p-3 sm:left-6 ${glass}`}>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ageing">Preview — not live conditions</p>
          <label className="mt-2 block text-xs text-night-muted">
            Time of day
            <select value={phase ?? ""} onChange={(e) => setPhase((e.target.value || null) as DayPhase | null)} className="mt-1 min-h-11 w-full rounded-lg border border-night-line bg-night px-2 text-sm text-night-fg">
              <option value="">Real London time</option>
              {PHASES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-2 block text-xs text-night-muted">
            Weather
            <select value={kind ?? ""} onChange={(e) => setKind((e.target.value || null) as WeatherKind | null)} className="mt-1 min-h-11 w-full rounded-lg border border-night-line bg-night px-2 text-sm text-night-fg">
              <option value="">Real London weather</option>
              {WEATHER_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
        </section>
      ) : null}
    </main>
  );
}

const NO_LANDMARKS: typeof LANDMARKS = [];

function Row({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt className="text-night-muted">{k}</dt>
      <dd className="min-w-0">{v}</dd>
    </>
  );
}

function MenuItem({ on, onClick, disabled, children }: { on: boolean; onClick(): void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} className={`block min-h-11 w-full rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-electric disabled:opacity-40 ${on ? "bg-electric text-night [&_span]:text-night/70" : "hover:bg-night-panel"}`}>
      {children}
    </button>
  );
}

function StatCard({ s }: { s: StatLine }) {
  return (
    <Link to="/explained/$metricId" params={{ metricId: s.id }} className={`block w-52 rounded-2xl px-3.5 py-2.5 transition-colors hover:bg-night/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric ${glass}`}>
      <p className="truncate font-mono text-[10px] uppercase tracking-[0.1em] text-night-muted">{s.title}</p>
      <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums">{s.value}</p>
      <p className="mt-0.5 truncate font-mono text-[10px] text-night-muted">
        {s.source}
        {s.period ? ` · ${s.period}` : ""}
      </p>
      <p className="truncate font-mono text-[10px] text-night-muted">
        {s.asOf ? `Published ${fmtDate(s.asOf)}` : "Publication date not published"}
        {s.nextDue ? ` · next ${fmtDate(s.nextDue)}` : ""}
      </p>
    </Link>
  );
}
