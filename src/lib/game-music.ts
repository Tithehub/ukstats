/** Retro chiptune of "Rule, Britannia!" (Thomas Arne, 1740, public domain), synthesised with Web Audio — no samples.
 *  Melody and bass are taken note for note from the public-domain Mutopia Project edition (Neithardt's 1850 setting):
 *  the whole song, verse then the "Rule, Britannia! Britannia, rule the waves" chorus, on a loop.
 *  Each entry is "midi note:length in sixteenths"; note 0 is a rest. */
const track = (s: string) => s.split(" ").map((e) => { const [n, d] = e.split(":"); return [Number(n), Number(d)] as const; });
const LEAD = track("65:2 70:4 70:4 70:1 72:1 74:1 75:1 77:2 70:2 72:4 72:2 74:1 75:1 74:4 0:2 65:2 70:1 72:1 70:1 72:1 74:1 75:1 74:1 75:1 77:2 72:2 74:2 72:2 70:2 72:1 74:1 72:2 70:2 69:4 0:2 65:2 69:2 65:2 72:2 69:2 77:2 76:1 74:1 72:1 70:1 69:1 67:1 65:4 67:3 65:1 65:4 0:4 70:4 70:3 65:1 67:4 0:2 70:2 75:3 74:1 72:2 70:2 69:4 0:2 72:2 77:4 75:4 74:1 70:1 75:1 72:1 77:2 75:2 74:4 72:3 70:1 70:4 0:4 74:6 74:2 75:2 75:2 0:2 74:2 75:3 74:1 72:2 70:2 69:4 0:2 72:2 77:4 75:4 74:1 70:1 75:1 72:1 77:2 75:2 74:4 72:4 70:4 0:2");
const BASS = track("53:2 46:4 46:4 55:2 53:1 51:1 53:2 55:2 51:4 53:4 46:4 0:2 53:2 46:4 58:4 57:4 58:2 57:2 55:4 48:4 53:4 0:2 53:2 53:4 53:4 41:2 43:2 45:2 46:2 48:4 48:4 53:4 0:4 46:4 46:3 46:1 51:4 0:2 50:2 48:3 50:1 51:2 52:2 53:4 0:2 53:2 50:4 48:4 46:2 48:2 50:2 51:2 53:4 41:4 46:4 0:4 46:2 50:1 53:1 58:2 56:2 55:2 55:2 0:2 56:2 55:3 53:1 51:2 52:2 53:4 0:2 51:2 50:4 48:4 46:2 48:2 50:2 51:2 53:4 41:4 46:4 0:2");
const STEP = 0.14; // seconds per sixteenth
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export interface Music { start(): void; stop(): void; dispose(): void }

export function createMusic(): Music {
  let ctx: AudioContext | null = null, gain: GainNode | null = null, timer: ReturnType<typeof setInterval> | null = null;
  const tone = (f: number, at: number, len: number, type: OscillatorType, vol: number) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(g).connect(gain!); o.start(at); o.stop(at + len + 0.02);
  };
  // Each voice keeps its own place in the tune; both are the same length, so they loop in step.
  const voices = [
    { notes: LEAD, i: 0, at: 0, type: "square" as OscillatorType, vol: 0.05, loops: 0 },
    { notes: BASS, i: 0, at: 0, type: "triangle" as OscillatorType, vol: 0.13, loops: 0 },
  ];
  const total = LEAD.reduce((n, [, d]) => n + d, 0) * STEP;
  let origin = 0;
  const tick = () => {
    if (!ctx) return;
    const horizon = ctx.currentTime + 0.3;
    for (const v of voices) {
      for (let when = origin + v.loops * total + v.at; when < horizon; when = origin + v.loops * total + v.at) {
        const [n, d] = v.notes[v.i]!;
        if (n) tone(hz(n), when, d * STEP * 0.92, v.type, v.vol);
        v.at += d * STEP; v.i++;
        if (v.i >= v.notes.length) { v.i = 0; v.at = 0; v.loops++; }
      }
    }
  };
  return {
    start() {
      if (!ctx) { const AC = window.AudioContext ?? (window as any).webkitAudioContext; ctx = new AC(); gain = ctx.createGain(); gain.gain.value = 0.6; gain.connect(ctx.destination); }
      void ctx.resume(); if (timer) return;
      // The clock freezes while paused, so the tune carries on from where it stopped.
      if (!origin) origin = ctx.currentTime + 0.05; timer = setInterval(tick, 60);
    },
    stop() { if (timer) clearInterval(timer); timer = null; void ctx?.suspend(); },
    dispose() { this.stop(); void ctx?.close(); ctx = null; origin = 0; for (const v of voices) { v.i = 0; v.at = 0; v.loops = 0; } },
  };
}
