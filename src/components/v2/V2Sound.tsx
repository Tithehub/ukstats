import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { setVoiceGate } from "@/lib/voice-channel";

/** Home-page-only sound switch beside the menu: the presenter stays silent (reading on screen) until the visitor asks for sound. Lives outside the broadcast, so broadcast URLs keep their own behaviour. */
export function V2Sound() {
  const [on, setOn] = useState(false);
  useEffect(() => { setVoiceGate(false); return () => setVoiceGate(true); }, []);
  const toggle = () => { setVoiceGate(!on); setOn(!on); };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? "Turn presenter sound off" : "Turn presenter sound on"}
      className="fixed left-[calc(50%+1.75rem)] top-[max(0.375rem,env(safe-area-inset-top))] z-40 inline-flex h-10 items-center gap-1.5 rounded-full border border-night-line/70 bg-night/60 px-3 font-mono text-[12px] font-semibold uppercase tracking-wide text-night-fg opacity-80 backdrop-blur-md transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-electric motion-reduce:transition-none">
      {on ? <Volume2 aria-hidden="true" className="size-4" /> : <VolumeX aria-hidden="true" className="size-4" />}
      {on ? "Sound on" : "Tap for sound"}
    </button>
  );
}
