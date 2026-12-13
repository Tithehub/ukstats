import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import { V2Menu } from "@/components/v2/V2Menu";
import { V2Sound } from "@/components/v2/V2Sound";
import type { LayoutPref } from "@/lib/v2-layout";

const round = "inline-flex size-10 items-center justify-center rounded-full border border-night-line/70 bg-night/70 text-night-fg backdrop-blur-md focus-visible:outline-2 focus-visible:outline-electric";
const opt = "min-h-11 rounded-lg border px-3 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-electric";
const PREFS: { id: LayoutPref; label: string }[] = [{ id: "auto", label: "Automatic" }, { id: "landscape", label: "Landscape" }, { id: "portrait", label: "Portrait" }];
type Lock = { release(): Promise<void> };

/** Home-page-only controls over the broadcast: menu, sound, full screen, and (inside the menu) layout and keep-awake. They fade back while nobody is using them and return on any touch, pointer movement, key or focus. Never rendered on broadcast addresses. */
export function V2Controls({ pref, onPref }: { pref: LayoutPref; onPref: (p: LayoutPref) => void }) {
  const [idle, setIdle] = useState(false);
  const [canFs, setCanFs] = useState(false);
  const [fs, setFs] = useState(false);
  const [canWake, setCanWake] = useState(false);
  const [awake, setAwake] = useState(false);
  const lock = useRef<Lock | null>(null);

  useEffect(() => {
    let t = window.setTimeout(() => setIdle(true), 6000);
    const wake = () => { setIdle(false); window.clearTimeout(t); t = window.setTimeout(() => setIdle(true), 6000); };
    const evs = ["pointermove", "pointerdown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => { window.clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, wake)); };
  }, []);

  useEffect(() => {
    // Not every browser (iPhone Safari, some TVs) can put a page full screen or hold the screen awake: offer only what works here.
    setCanFs(!!document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === "function");
    setCanWake("wakeLock" in navigator);
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen().catch(() => {});
  }, []);

  // Keep-awake is asked for by the visitor only, re-taken when the tab comes back, and released on leaving or switching it off.
  useEffect(() => {
    if (!awake) return;
    let gone = false;
    const take = () => {
      (navigator as unknown as { wakeLock: { request(t: "screen"): Promise<Lock> } }).wakeLock.request("screen")
        .then((l) => { if (gone) void l.release(); else lock.current = l; }).catch(() => setAwake(false));
    };
    const back = () => { if (document.visibilityState === "visible") take(); };
    take(); document.addEventListener("visibilitychange", back);
    return () => { gone = true; document.removeEventListener("visibilitychange", back); void lock.current?.release().catch(() => {}); lock.current = null; };
  }, [awake]);

  const on = "border-electric bg-electric text-night", off = "border-night-line text-night-fg hover:bg-night-panel";
  const viewing = (
    <section aria-label="Viewing" className="mb-2 border-b border-night-line/50 px-2 pb-3">
      <h3 className="py-2 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-night-fg">Viewing</h3>
      <div role="group" aria-label="Broadcast layout" className="grid grid-cols-3 gap-1.5">
        {PREFS.map((p) => <button key={p.id} type="button" aria-pressed={pref === p.id} onClick={() => onPref(p.id)} className={`${opt} ${pref === p.id ? on : off}`}>{p.label}</button>)}
      </div>
      <p className="mt-1.5 text-[12px] text-night-muted">Automatic picks the layout that fits this screen.</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {canFs ? <button type="button" onClick={toggleFs} className={`${opt} ${off}`}>{fs ? "Exit full screen" : "Full screen"}</button> : null}
        {canWake ? <button type="button" aria-pressed={awake} onClick={() => setAwake((a) => !a)} className={`${opt} ${awake ? on : off}`}>Keep screen awake</button> : null}
      </div>
    </section>
  );
  return (
    <div data-v2-controls className={`fixed left-1/2 top-[max(0.375rem,env(safe-area-inset-top))] z-40 flex -translate-x-1/2 items-center gap-1.5 transition-opacity duration-500 focus-within:opacity-100 hover:opacity-100 motion-reduce:transition-none ${idle ? "opacity-30" : "opacity-90"}`}>
      <V2Menu className={round}>{viewing}</V2Menu>
      <V2Sound />
      {canFs ? <button type="button" onClick={toggleFs} aria-label={fs ? "Exit full screen" : "Full screen"} className={round}>{fs ? <Minimize aria-hidden="true" className="size-5" /> : <Maximize aria-hidden="true" className="size-5" />}</button> : null}
    </div>
  );
}
