import { useEffect, useState, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { onVoiceNote, primeVoice, setVoiceGate, voiceNote } from "@/lib/voice-channel";

const KEY = "ukstats_v2_sound";

/** Home-page-only sound state (one per page): the presenter stays silent (reading on screen) until the visitor asks for sound, and the label never claims sound that is not playing. Lives outside the broadcast, so broadcast URLs keep their own behaviour. */
export function useV2Sound() {
  const [on, setOn] = useState(false);
  const note = useSyncExternalStore(onVoiceNote, voiceNote, () => "idle" as const);
  useEffect(() => {
    // Remember the visitor's choice; the browser may still ask for one tap before it lets sound play.
    let saved = false;
    try {
      saved = localStorage.getItem(KEY) === "on";
    } catch {
      /* storage unavailable */
    }
    setOn(saved);
    setVoiceGate(saved);
    return () => setVoiceGate(true);
  }, []);
  const blocked = on && note === "blocked";
  const toggle = () => {
    const next = blocked ? true : !on;
    if (next) primeVoice();
    setVoiceGate(next);
    setOn(next);
    try {
      localStorage.setItem(KEY, next ? "on" : "off");
    } catch {
      /* storage unavailable */
    }
    if (next) window.__lovableEvents?.track?.("project.sound_enabled", {});
  };
  const silent = on && note === "missing";
  const text = !on || blocked ? "Tap for sound" : silent ? "No voice yet" : "Sound on";
  const label = !on
    ? "Turn presenter sound on"
    : blocked
      ? "Your browser is blocking sound. Tap to allow presenter sound"
      : silent
        ? "Sound is on. This line has not been voiced yet, so it is shown without sound. Turn presenter sound off"
        : "Turn presenter sound off";
  return { on, blocked, silent, text, label, toggle };
}
export type V2SoundState = ReturnType<typeof useV2Sound>;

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
