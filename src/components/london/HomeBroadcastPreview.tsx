import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Maximize, Minimize, Volume2, VolumeX } from "lucide-react";
import closed from "@/assets/stream/orbit-presenter-closed-clean.png";
import { newsroomLive } from "@/lib/home-live-news";
import { nextTurn, onVoiceNote, primeVoice, setVoiceGate, voiceNote } from "@/lib/voice-channel";

const Newsroom = lazy(() =>
  import("@/components/stream/BroadcastView").then((m) => ({ default: m.BroadcastView })),
);
class PreviewBoundary extends Component<
  { children: ReactNode; onFailure: () => void; fallback: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onFailure();
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function HomeBroadcastPreview({ active }: { active: boolean }) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(true);
  const [intersecting, setIntersecting] = useState(true);
  const [sound, setSound] = useState(false);
  const [lastTick, setLastTick] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [full, setFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  const note = useSyncExternalStore(onVoiceNote, voiceNote, () => "idle" as const);
  const enabled = active && visible && intersecting && mounted && !failed;
  const live = newsroomLive(lastTick, now, enabled, failed);
  const tick = useCallback((_time: number) => {
    const current = Date.now();
    setLastTick(current);
    setNow(current);
  }, []);
  const failure = useCallback(() => {
    setSound(false);
    setFailed(true);
    setVoiceGate(false);
    nextTurn();
  }, []);
  useEffect(() => {
    setVoiceGate(false);
    const raf = requestAnimationFrame(() => setMounted(true));
    setCanFull(!!document.fullscreenEnabled);
    const visibility = () => {
      setVisible(!document.hidden);
      if (document.hidden) {
        setSound(false);
        setVoiceGate(false);
        nextTurn();
      }
    };
    const fullscreen = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("fullscreenchange", fullscreen);
    const observer = new IntersectionObserver(([entry]) =>
      setIntersecting(!!entry?.isIntersecting),
    );
    if (root.current) observer.observe(root.current);
    const sizes = new ResizeObserver(([entry]) => {
      if (entry && (entry.contentRect.width < 1 || entry.contentRect.height < 1)) failure();
    });
    if (frame.current) sizes.observe(frame.current);
    const timer = setInterval(() => setNow(Date.now()), 1000);
    setNow(Date.now());
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      observer.disconnect();
      sizes.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", fullscreen);
      setVoiceGate(false);
      nextTurn();
    };
  }, [failure]);
  useEffect(() => {
    if (!enabled) {
      setSound(false);
      setLastTick(null);
      setVoiceGate(false);
      nextTurn();
    }
  }, [enabled]);
  useEffect(() => {
    if (!enabled) return;
    const timeout = setTimeout(() => {
      if (!lastTick) failure();
    }, 20_000);
    return () => clearTimeout(timeout);
  }, [enabled, lastTick, failure]);
  useEffect(() => {
    if (enabled && lastTick !== null && now - lastTick > 10_000) failure();
  }, [enabled, lastTick, now, failure]);
  const mute = () => {
    const next = note === "blocked" || !sound;
    if (next) primeVoice();
    setVoiceGate(next);
    setSound(next);
  };
  const stop = () => {
    setVoiceGate(false);
    nextTurn();
  };
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void root.current?.requestFullscreen().catch(() => {});
  };
  const fallback = (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-night px-4 text-center">
      <p className="text-sm font-semibold">Preview unavailable</p>
      <p className="text-[11px] text-night-muted">The full newsroom is still available to open.</p>
      <button
        type="button"
        className="min-h-11 px-3 text-xs underline"
        onClick={() => {
          setLastTick(null);
          setFailed(false);
          setAttempt((a) => a + 1);
        }}
      >
        Retry preview
      </button>
    </div>
  );
  const icon =
    "inline-flex size-11 items-center justify-center rounded-md hover:bg-night-line/60 focus-visible:outline-2 focus-visible:outline-electric disabled:opacity-40";
  return (
    <section
      ref={root}
      data-london-protected
      aria-label="Live newsroom preview"
      className="london-newsroom w-full overflow-hidden rounded-lg border border-night-line/60 bg-night shadow-xl"
    >
      <div ref={frame} className="london-newsroom-frame relative aspect-video overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center bg-night">
          <img src={closed} alt="" className="h-full w-auto opacity-65" loading="lazy" />
          <span className="absolute bottom-3 left-3 font-mono text-[10px] uppercase text-night-fg">
            {active ? "Loading newsroom…" : "Preview paused"}
          </span>
        </div>
        {enabled ? (
          <PreviewBoundary key={attempt} onFailure={failure} fallback={fallback}>
            <Suspense fallback={null}>
              <Newsroom layout="landscape" variant="orbit" preview={{ sound, onTick: tick }} />
            </Suspense>
          </PreviewBoundary>
        ) : failed ? (
          fallback
        ) : null}
        {!failed ? (
          <Link
            to="/broadcast"
            onClick={stop}
            aria-label="Open full UKStats broadcast"
            className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-electric"
          />
        ) : null}
        {live ? (
          <span
            aria-label="Live virtual newsroom"
            className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-1.5 rounded-sm bg-destructive px-2 py-1 font-mono text-[10px] font-bold text-destructive-foreground"
          >
            <span className="size-1.5 rounded-full bg-destructive-foreground" /> LIVE
          </span>
        ) : null}
        <span className="pointer-events-none absolute right-3 top-3 z-20 rounded-sm bg-night/85 px-2 py-1 font-mono text-[9px] text-night-fg">
          AI presenter
        </span>
      </div>
      <div className="flex min-h-12 items-center justify-between gap-2 px-3 text-night-fg">
        <div className="min-w-0">
          <p className="text-xs font-semibold">UKStats newsroom</p>
          <p className="truncate font-mono text-[9px] text-night-muted">
            {!sound
              ? "Muted · official figures"
              : note === "missing"
                ? "No saved audio for this line"
                : note === "blocked"
                  ? "Tap sound to allow playback"
                  : note === "playing"
                    ? "Saved presenter audio"
                    : "Sound enabled · awaiting saved audio"}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            className={icon}
            disabled={!live}
            aria-label={
              sound && note !== "blocked" ? "Mute newsroom preview" : "Unmute newsroom preview"
            }
            onClick={mute}
          >
            {sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          </button>
          {canFull ? (
            <button
              type="button"
              className={icon}
              aria-label={full ? "Exit preview fullscreen" : "Fullscreen newsroom preview"}
              onClick={fullscreen}
            >
              {full ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
            </button>
          ) : null}
          <Link
            to="/broadcast"
            onClick={stop}
            className={icon}
            aria-label="Expand to full broadcast"
          >
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
