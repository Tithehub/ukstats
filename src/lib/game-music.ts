/** Retro chiptune of "Rule, Britannia!" (Thomas Arne, 1740, public domain), synthesised with Web Audio — no samples.
 *  Melody and bass are taken note for note from the public-domain Mutopia Project edition (Neithardt's 1850 setting):
 *  the whole song, verse then the "Rule, Britannia! Britannia, rule the waves" chorus, on a loop.
 *  Each entry is "midi note:length in sixteenths"; note 0 is a rest. */
const track = (s: string) =>
  s.split(" ").map((e) => {
    const [n, d] = e.split(":");
    return [Number(n), Number(d)] as const;
  });
const LEAD = track(
  "65:2 70:4 70:4 70:1 72:1 74:1 75:1 77:2 70:2 72:4 72:2 74:1 75:1 74:4 0:2 65:2 70:1 72:1 70:1 72:1 74:1 75:1 74:1 75:1 77:2 72:2 74:2 72:2 70:2 72:1 74:1 72:2 70:2 69:4 0:2 65:2 69:2 65:2 72:2 69:2 77:2 76:1 74:1 72:1 70:1 69:1 67:1 65:4 67:3 65:1 65:4 0:4 70:4 70:3 65:1 67:4 0:2 70:2 75:3 74:1 72:2 70:2 69:4 0:2 72:2 77:4 75:4 74:1 70:1 75:1 72:1 77:2 75:2 74:4 72:3 70:1 70:4 0:4 74:6 74:2 75:2 75:2 0:2 74:2 75:3 74:1 72:2 70:2 69:4 0:2 72:2 77:4 75:4 74:1 70:1 75:1 72:1 77:2 75:2 74:4 72:4 70:4 0:2",
);
const BASS = track(
  "53:2 46:4 46:4 55:2 53:1 51:1 53:2 55:2 51:4 53:4 46:4 0:2 53:2 46:4 58:4 57:4 58:2 57:2 55:4 48:4 53:4 0:2 53:2 53:4 53:4 41:2 43:2 45:2 46:2 48:4 48:4 53:4 0:4 46:4 46:3 46:1 51:4 0:2 50:2 48:3 50:1 51:2 52:2 53:4 0:2 53:2 50:4 48:4 46:2 48:2 50:2 51:2 53:4 41:4 46:4 0:4 46:2 50:1 53:1 58:2 56:2 55:2 55:2 0:2 56:2 55:3 53:1 51:2 52:2 53:4 0:2 51:2 50:4 48:4 46:2 48:2 50:2 51:2 53:4 41:4 46:4 0:2",
);
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** "Jingle Bells" (James Lord Pierpont, 1857, public domain): verse then chorus in C, with a root-and-fifth bass. */
const JINGLE_LEAD = track(
  // Dashing through the snow…
  "67:4 76:4 74:4 72:4 67:12 67:2 67:2 67:4 76:4 74:4 72:4 69:16 69:4 77:4 76:4 74:4 71:16 79:4 79:4 77:4 74:4 76:16 " +
    "67:4 76:4 74:4 72:4 67:16 67:4 76:4 74:4 72:4 69:12 69:4 69:4 77:4 76:4 74:4 79:4 79:4 79:4 79:4 81:4 79:4 77:4 74:4 72:8 79:8 " +
    // Jingle bells, jingle bells…
    "76:4 76:4 76:8 76:4 76:4 76:8 76:4 79:4 72:6 74:2 76:16 77:4 77:4 77:6 77:2 77:4 76:4 76:4 76:2 76:2 76:4 74:4 74:4 76:4 74:8 79:8 " +
    "76:4 76:4 76:8 76:4 76:4 76:8 76:4 79:4 72:6 74:2 76:16 77:4 77:4 77:6 77:2 77:4 76:4 76:4 76:2 76:2 79:4 79:4 77:4 74:4 72:12 0:4",
);
const ROOTS: Record<string, readonly [number, number]> = {
  C: [48, 55],
  F: [41, 48],
  G: [43, 50],
  D: [50, 45],
};
const JINGLE_BASS = track(
  "C C C F F G G C C C C F F G G C C C C C F C D G C C C C F C G C"
    .split(" ")
    .map((c) => {
      const [r, f] = ROOTS[c] ?? [48, 55];
      return `${r}:4 ${f}:4 ${r}:4 ${f}:4`;
    })
    .join(" "),
);

export type Tune = {
  name: string;
  lead: readonly (readonly [number, number])[];
  bass: readonly (readonly [number, number])[];
  /** Seconds per sixteenth. */ step: number;
};
export const RULE_BRITANNIA: Tune = {
  name: "Rule, Britannia!",
  lead: LEAD,
  bass: BASS,
  step: 0.14,
};
export const JINGLE_BELLS: Tune = {
  name: "Jingle Bells",
  lead: JINGLE_LEAD,
  bass: JINGLE_BASS,
  step: 0.11,
};
/** The Christmas edition plays Rule, Britannia! once, then Jingle Bells, and keeps alternating; the normal game loops Rule, Britannia! alone. */
export function playlist(festive: boolean): Tune[] {
  return festive ? [RULE_BRITANNIA, JINGLE_BELLS] : [RULE_BRITANNIA];
}
export const tuneSixteenths = (notes: Tune["lead"]) => notes.reduce((n, [, d]) => n + d, 0);

export interface Music {
  start(): void;
  stop(): void;
  dispose(): void;
}

export function createMusic(festive = false): Music {
  const tunes = playlist(festive);
  let ctx: AudioContext | null = null,
    gain: GainNode | null = null,
    timer: ReturnType<typeof setInterval> | null = null;
  const tone = (f: number, at: number, len: number, type: OscillatorType, vol: number) => {
    const o = ctx!.createOscillator(),
      g = ctx!.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(g).connect(gain!);
    o.start(at);
    o.stop(at + len + 0.02);
  };
  // Each voice keeps its own place in the current tune; when both reach the end, the next tune in the playlist starts.
  const voices = [
    { part: "lead" as const, i: 0, at: 0, type: "square" as OscillatorType, vol: 0.05 },
    { part: "bass" as const, i: 0, at: 0, type: "triangle" as OscillatorType, vol: 0.13 },
  ];
  let origin = 0,
    tuneIndex = 0,
    tuneStart = 0;
  const tick = () => {
    if (!ctx) return;
    const horizon = ctx.currentTime + 0.3;
    for (let guard = 0; guard < 4; guard++) {
      const tune = tunes[tuneIndex % tunes.length]!;
      let finished = true;
      for (const v of voices) {
        const notes = tune[v.part];
        while (v.i < notes.length && origin + tuneStart + v.at < horizon) {
          const [n, d] = notes[v.i]!;
          if (n) tone(hz(n), origin + tuneStart + v.at, d * tune.step * 0.92, v.type, v.vol);
          v.at += d * tune.step;
          v.i++;
        }
        if (v.i < notes.length) finished = false;
      }
      if (!finished) break;
      tuneStart += tuneSixteenths(tune.lead) * tune.step;
      tuneIndex++;
      for (const v of voices) {
        v.i = 0;
        v.at = 0;
      }
    }
  };
  return {
    start() {
      if (!ctx) {
        const AC =
          window.AudioContext ??
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        gain = ctx.createGain();
        gain.gain.value = 0.6;
        gain.connect(ctx.destination);
      }
      void ctx.resume();
      if (timer) return;
      // The clock freezes while paused, so the tune carries on from where it stopped.
      if (!origin) origin = ctx.currentTime + 0.05;
      timer = setInterval(tick, 60);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
      void ctx?.suspend();
    },
    dispose() {
      this.stop();
      void ctx?.close();
      ctx = null;
      origin = 0;
      tuneIndex = 0;
      tuneStart = 0;
      for (const v of voices) {
        v.i = 0;
        v.at = 0;
      }
    },
  };
}
