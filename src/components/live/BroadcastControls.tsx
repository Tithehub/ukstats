import { Link } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Radio,
  RectangleHorizontal,
  RectangleVertical,
} from "lucide-react";
import { useIdleFade } from "@/components/v2/view-hooks";
import type { FrameLayout } from "@/lib/v2-layout";

const btn =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-night-fg hover:bg-night-panel focus-visible:outline-2 focus-visible:outline-electric disabled:opacity-40 min-[1800px]:size-14";

/** One visitor's own viewing controls. Nothing here reaches the shared rotation: it only tells the page which figure this screen shows. */
export function BroadcastControls({
  section,
  index,
  count,
  live,
  layout,
  bottom,
  onPrev,
  onNext,
  onPause,
  onLive,
}: {
  section: string;
  index: number;
  count: number;
  /** Following the shared clock. */ live: boolean;
  layout: FrameLayout;
  /** Distance from the bottom of the window, in px. */ bottom: number;
  onPrev: () => void;
  onNext: () => void;
  onPause: () => void;
  onLive: () => void;
}) {
  const idle = useIdleFade();
  const none = count === 0;
  return (
    <div
      data-broadcast-controls
      role="group"
      aria-label="Viewing controls — these change only your screen"
      style={{ bottom: `max(${bottom}px, env(safe-area-inset-bottom))` }}
      className={`fixed left-1/2 z-50 flex max-w-[calc(100vw-0.5rem)] -translate-x-1/2 items-center gap-0.5 rounded-full border border-night-line/70 bg-night/80 px-1.5 py-1 text-night-fg shadow-xl backdrop-blur-md transition-opacity duration-500 focus-within:opacity-100 hover:opacity-100 motion-reduce:transition-none ${idle && live ? "opacity-30" : "opacity-95"}`}
    >
      <button
        type="button"
        onClick={onPrev}
        disabled={none}
        aria-label="Previous statistic"
        className={btn}
      >
        <ChevronLeft aria-hidden="true" className="size-6" />
      </button>
      {live ? (
        <button
          type="button"
          onClick={onPause}
          disabled={none}
          aria-label="Pause automatic rotation"
          className={btn}
        >
          <Pause aria-hidden="true" className="size-5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={onLive}
          disabled={none}
          aria-label="Resume automatic rotation"
          className={btn}
        >
          <Play aria-hidden="true" className="size-5" />
        </button>
      )}
      <button
        type="button"
        onClick={onNext}
        disabled={none}
        aria-label="Next statistic"
        className={btn}
      >
        <ChevronRight aria-hidden="true" className="size-6" />
      </button>
      <p
        aria-live="polite"
        className="whitespace-nowrap px-2 text-center font-mono text-[13px] leading-tight tabular-nums min-[1800px]:text-[16px]"
      >
        <span className="block">{none ? "No figures" : `${index + 1} of ${count}`}</span>
        <span
          className={`block text-[11px] font-semibold uppercase tracking-wider ${live ? "text-night-muted" : "text-stream-yellow"}`}
        >
          {live ? "Live rotation" : "Paused · yours"}
        </span>
      </p>
      {live ? null : (
        <button
          type="button"
          onClick={onLive}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-destructive px-3 text-[13px] font-bold uppercase text-destructive-foreground focus-visible:outline-2 focus-visible:outline-electric"
        >
          <Radio aria-hidden="true" className="size-4" />
          <span className="whitespace-nowrap">
            <span className="max-[420px]:sr-only [@media(max-height:480px)]:sr-only">
              Return to{" "}
            </span>
            LIVE
          </span>
        </button>
      )}
      {layout === "portrait" ? (
        <Link
          to="/live/$section/watch"
          params={{ section }}
          search={{ view: "wide" }}
          replace
          aria-label="Wide broadcast shape"
          className={btn}
        >
          <RectangleHorizontal aria-hidden="true" className="size-5" />
        </Link>
      ) : (
        <Link
          to="/live/$section/watch"
          params={{ section }}
          search={{ view: "upright" }}
          replace
          aria-label="Upright broadcast shape"
          className={btn}
        >
          <RectangleVertical aria-hidden="true" className="size-5" />
        </Link>
      )}
    </div>
  );
}
