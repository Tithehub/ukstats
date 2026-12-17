import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import sceneAsset from "@/assets/london-scene.json.asset.json";
import stone from "@/assets/london-stone.jpg.asset.json";
import stoneNormal from "@/assets/london-stone-normal.jpg.asset.json";
import paving from "@/assets/london-paving.jpg.asset.json";
import asphalt from "@/assets/london-asphalt.jpg.asset.json";
import type { QualitySpec } from "@/lib/london/quality";
import type { SceneWeather } from "@/lib/london/weather";
import type { Landmark } from "@/lib/london/markers";
import { isLondonData, type LondonData } from "./scene/data";
import { LondonEngine, type EngineSettings } from "./scene/engine";

export interface SceneHandle {
  reset(): void;
  /** Current frame as a JPEG data address (used to make the still-picture fallback). */
  capture(): string | null;
}

let dataOnce: Promise<LondonData> | null = null;
/** The baked street layout: one download per visit, with a time limit so a stalled request cannot hang the page. */
function loadData(): Promise<LondonData> {
  return (dataOnce ??= (async () => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20_000);
    try {
      const res = await fetch(sceneAsset.url, { signal: ctl.signal });
      if (!res.ok) throw new Error("The London map file could not be downloaded.");
      const json: unknown = await res.json();
      if (!isLondonData(json)) throw new Error("The London map file is incomplete.");
      return json;
    } finally {
      clearTimeout(timer);
    }
  })().catch((e: unknown) => {
    dataOnce = null;
    throw e;
  }));
}

export default function LondonScene({
  spec,
  view,
  settings,
  instant,
  weather,
  landmarks,
  reducedMotion,
  handle,
  onProgress,
  onReady,
  onFail,
  onSlow,
  onLost,
  onPick,
  onInteract,
}: {
  spec: QualitySpec;
  view: string;
  settings: EngineSettings;
  /** The moment to show; the scene then keeps time by itself. */
  instant: Date;
  weather: SceneWeather;
  landmarks: readonly Landmark[];
  reducedMotion: boolean;
  handle: Ref<SceneHandle>;
  onProgress(share: number, label: string): void;
  onReady(): void;
  onFail(reason: string): void;
  onSlow(): void;
  onLost(): void;
  onPick(id: string): void;
  onInteract(): void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<LondonEngine | null>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const cb = useRef({ onProgress, onReady, onFail, onSlow, onLost, onInteract });
  cb.current = { onProgress, onReady, onFail, onSlow, onLost, onInteract };
  const latest = useRef({ view, settings, instant, weather });
  latest.current = { view, settings, instant, weather };

  useImperativeHandle(handle, () => ({
    reset: () => engine.current?.reset(),
    capture: () => engine.current?.snapshotImage() ?? null,
  }));

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    let made: LondonEngine | null = null;
    cb.current.onProgress(0.03, "Downloading the map of London");
    void (async () => {
      try {
        const data = await loadData();
        if (gone) return;
        made = await LondonEngine.create({
          canvas: el,
          data,
          spec,
          textures: { stone: stone.url, stoneNormal: stoneNormal.url, paving: paving.url, asphalt: asphalt.url },
          reducedMotion,
          view: latest.current.view,
          markers: landmarks.map((l) => ({ id: l.id, lat: l.lat, lon: l.lon, y: l.y, ...(l.far ? { far: true } : {}) })),
          onProgress: (s, label) => cb.current.onProgress(s, label),
          onSlow: () => cb.current.onSlow(),
          onLost: () => cb.current.onLost(),
          onInteract: () => cb.current.onInteract(),
          onMarkers: (list) => {
            for (const m of list) {
              const b = pins.current.get(m.id);
              if (!b) continue;
              b.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px) translate(-50%, -100%)`;
              b.style.visibility = m.shown ? "visible" : "hidden";
            }
          },
        });
        if (gone) {
          made.dispose();
          return;
        }
        engine.current = made;
        made.setSettings(latest.current.settings);
        made.setWeather(latest.current.weather);
        made.setInstant(latest.current.instant);
        made.start();
        el.dataset["sceneReady"] = "true";
        cb.current.onReady();
      } catch (e) {
        if (!gone) cb.current.onFail(e instanceof Error && e.message ? e.message : "The 3D view could not start on this device.");
      }
    })();
    const ro = new ResizeObserver(() => engine.current?.resize());
    ro.observe(el);
    return () => {
      gone = true;
      ro.disconnect();
      engine.current = null;
      made?.dispose();
    };
    // the engine is rebuilt only when the quality level changes
  }, [spec, reducedMotion, landmarks]);

  useEffect(() => engine.current?.setView(view), [view]);
  useEffect(() => engine.current?.setSettings(settings), [settings]);
  useEffect(() => engine.current?.setWeather(weather), [weather]);
  useEffect(() => engine.current?.setInstant(instant), [instant]);

  return (
    <div className="absolute inset-0">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Interactive view of central London. Drag or use the arrow keys to look around, plus and minus to zoom, zero to reset."
        className="block size-full touch-none cursor-grab outline-hidden focus-visible:ring-3 focus-visible:ring-electric active:cursor-grabbing"
      />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" data-london-pins>
        {landmarks.map((l) => (
          <button
            key={l.id}
            ref={(el) => {
              if (el) pins.current.set(l.id, el);
              else pins.current.delete(l.id);
            }}
            type="button"
            onClick={() => onPick(l.id)}
            style={{ visibility: "hidden" }}
            className="pointer-events-auto absolute left-0 top-0 flex flex-col items-center gap-1 outline-hidden"
          >
            <span className="rounded-full border border-night-line/70 bg-night/70 px-2.5 py-1 font-mono text-[11px] font-medium text-night-fg shadow-lg backdrop-blur-md transition-colors hover:border-electric hover:bg-night/90 [button:focus-visible_&]:border-electric">
              {l.name}
            </span>
            <span aria-hidden="true" className="h-4 w-px bg-night-fg/70" />
            <span aria-hidden="true" className="size-2 rounded-full border border-night bg-electric" />
          </button>
        ))}
      </div>
    </div>
  );
}
