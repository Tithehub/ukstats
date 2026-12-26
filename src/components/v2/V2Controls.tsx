import { useEffect, useRef, useState } from "react";
import { useFullscreen, useIdleFade } from "@/components/v2/view-hooks";
import { Maximize, Minimize } from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { ViewChoice } from "@/lib/v2-layout";
import { V2Menu } from "@/components/v2/V2Menu";
import * as Dialog from "@radix-ui/react-dialog";
import { V2Sound } from "@/components/v2/V2Sound";
import { useV2Sound } from "@/components/v2/useV2Sound";
import { V2NowNext } from "@/components/v2/V2NowNext";
import { setVoiceVolume, voiceVolume } from "@/lib/voice-channel";

const round =
  "inline-flex size-10 items-center justify-center rounded-full border border-night-line/70 bg-night/70 text-night-fg backdrop-blur-md focus-visible:outline-2 focus-visible:outline-electric";
const opt =
  "min-h-11 rounded-lg border px-3 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-electric";
type Lock = { release(): Promise<void> };

/** Visitor controls over the main broadcast: menu, sound, full screen, and (inside the menu) keep-awake. They fade back while nobody is using them and return on any touch, pointer movement, key or focus. Never rendered on the clean /globe/broadcast output. */
export function V2Controls({ view }: { view?: ViewChoice | undefined }) {
  const idle = useIdleFade();
  const { can: canFs, on: fs, toggle: toggleFs } = useFullscreen();
  const [canWake, setCanWake] = useState(false);
  const [awake, setAwake] = useState(false);
  const lock = useRef<Lock | null>(null);
  const sound = useV2Sound();
  const [canVol, setCanVol] = useState(false);
  const [vol, setVol] = useState(1);

  useEffect(() => {
    // Not every browser can hold the screen awake: offer only what works here.
    setCanWake("wakeLock" in navigator);
    // Offer a volume slider only where the browser lets a page set volume (iPhones follow their own buttons).
    try {
      const a = new Audio();
      a.volume = 0.5;
      setCanVol(a.volume === 0.5);
    } catch {
      setCanVol(false);
    }
    setVol(voiceVolume());
  }, []);

  // Keep-awake is asked for by the visitor only, re-taken when the tab comes back, and released on leaving or switching it off.
  useEffect(() => {
    if (!awake) return;
    let gone = false;
    const take = () => {
      (navigator as unknown as { wakeLock: { request(t: "screen"): Promise<Lock> } }).wakeLock
        .request("screen")
        .then((l) => {
          if (gone) void l.release();
          else lock.current = l;
        })
        .catch(() => setAwake(false));
    };
    const back = () => {
      if (document.visibilityState === "visible") take();
    };
    take();
    document.addEventListener("visibilitychange", back);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", back);
      void lock.current?.release().catch(() => {});
      lock.current = null;
    };
  }, [awake]);

  const on = "border-electric bg-electric text-night",
    off = "border-night-line text-night-fg hover:bg-night-panel";
  const viewing = (
    <section aria-label="Viewing" className="mb-2 border-b border-night-line/50 px-2 pb-3">
      <h3 className="py-2 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-night-fg">
        Viewing
      </h3>
      <V2NowNext />
      <Dialog.Close className={`${opt} ${off} mt-3 w-full`}>
        Return to the live broadcast
      </Dialog.Close>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <V2Sound s={sound} />
        {canFs ? (
          <button type="button" onClick={toggleFs} className={`${opt} ${off}`}>
            {fs ? "Exit full screen" : "Full screen"}
          </button>
        ) : null}
        {canWake ? (
          <button
            type="button"
            aria-pressed={awake}
            onClick={() => setAwake((a) => !a)}
            className={`${opt} ${awake ? on : off}`}
          >
            Keep screen awake
          </button>
        ) : null}
      </div>
      {canVol ? (
        <label className="mt-2 flex min-h-11 items-center gap-3 text-[13px] text-night-muted">
          <span className="shrink-0">Presenter volume</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(vol * 100)}
            onChange={(e) => {
              const v = Number(e.target.value) / 100;
              setVol(v);
              setVoiceVolume(v);
            }}
            className="h-11 min-w-0 flex-1 accent-(--electric)"
          />
        </label>
      ) : null}
      {/* For screens the window shape cannot speak for: upright signage, a tablet on a stand. */}
      <div role="group" aria-label="Broadcast shape" className="mt-2 flex flex-wrap gap-1.5">
        {(
          [
            ["Automatic", undefined],
            ["Wide", "wide"],
            ["Upright", "upright"],
          ] as const
        ).map(([label, v]) => (
          <Link
            key={label}
            to="/broadcast"
            search={v ? { view: v } : {}}
            replace
            aria-current={view === v ? "true" : undefined}
            className={`${opt} inline-flex items-center ${view === v ? on : off}`}
          >
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
  // The menu is a labelled button that stays readable while idle; the short links beside it are real links to the busiest destinations.
  const pill =
    "inline-flex h-10 items-center gap-1.5 rounded-full border border-night-line/70 bg-night/80 px-3.5 text-[13px] font-semibold text-night-fg backdrop-blur-md hover:bg-night-panel focus-visible:outline-2 focus-visible:outline-electric";
  return (
    <div
      data-v2-controls
      className={`fixed left-1/2 top-[max(0.375rem,env(safe-area-inset-top))] z-40 flex max-w-[calc(100vw-0.75rem)] -translate-x-1/2 items-center gap-1.5 transition-opacity duration-500 focus-within:opacity-100 hover:opacity-100 motion-reduce:transition-none ${idle ? "opacity-70" : "opacity-100"}`}
    >
      <V2Menu className={pill} label="Menu">
        {viewing}
      </V2Menu>
      <nav
        aria-label="Quick links"
        className={`hidden items-center gap-1.5 transition-opacity duration-500 sm:flex motion-reduce:transition-none ${idle ? "opacity-60" : "opacity-100"}`}
      >
        <Link to="/home" search={{}} className={pill}>
          Dashboard
        </Link>
        <Link to="/live" className={pill}>
          LIVE
        </Link>
        <Link to="/advertise" className={pill}>
          For Business
        </Link>
      </nav>
      <V2Menu className={round} search />
      <V2Sound s={sound} />
      {canFs ? (
        <button
          type="button"
          onClick={toggleFs}
          aria-label={fs ? "Exit full screen" : "Full screen"}
          className={round}
        >
          {fs ? (
            <Minimize aria-hidden="true" className="size-5" />
          ) : (
            <Maximize aria-hidden="true" className="size-5" />
          )}
        </button>
      ) : null}
    </div>
  );
}
