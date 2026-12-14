import { Volume2, VolumeX } from "lucide-react";
import type { V2SoundState } from "./useV2Sound";

/** The switch itself; the home page shows it on the control bar and again inside the control centre, both driven by the one state above. */
export function V2Sound({ s }: { s: V2SoundState }) {
  const { on, blocked, silent, text, label, toggle } = s;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on && !blocked}
      aria-label={label}
      title={silent ? "This line has not been voiced yet" : undefined}
      className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-night-line/70 bg-night/70 px-3 font-mono text-[12px] font-semibold uppercase tracking-wide text-night-fg backdrop-blur-md focus-visible:outline-2 focus-visible:outline-electric"
    >
      {on && !blocked && !silent ? (
        <Volume2 aria-hidden="true" className="size-4" />
      ) : (
        <VolumeX aria-hidden="true" className="size-4" />
      )}
      <span aria-live="polite">{text}</span>
    </button>
  );
}
