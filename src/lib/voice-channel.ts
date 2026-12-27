/** One presenter voice at a time across the whole page: claiming the channel stops whatever was playing. */
let active: { token: number; stop: () => void } | null = null;
let next = 0;
export function claimVoice(stop: () => void): number {
  const prev = active;
  active = null;
  try {
    prev?.stop();
  } catch {
    /* ignore */
  }
  active = { token: ++next, stop };
  return active.token;
}
export function releaseVoice(token: number): void {
  if (active?.token === token) active = null;
}
export function voiceActive(): boolean {
  return active !== null;
}

/* ---------- One page-wide audio player ----------
 * Every presenter line plays through this single element, so two clips can never sound at once:
 * starting a line swaps the source of the same element, and a clip whose turn has passed is dropped. */
export interface VoiceEl {
  src: string;
  muted?: boolean;
  volume?: number;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  pause(): void;
  play(): Promise<void>;
  removeAttribute?(n: string): void;
  load?(): void;
}
let player: VoiceEl | null = null;
let ctx: AudioContext | null = null;
let analyserNode: AnalyserNode | null = null;
let turn = 0;
let overlaps = 0;
let make: () => VoiceEl = () => {
  const a = new Audio();
  a.preload = "auto";
  try {
    ctx = new AudioContext();
    const s = ctx.createMediaElementSource(a);
    analyserNode = ctx.createAnalyser();
    analyserNode.fftSize = 512;
    s.connect(analyserNode);
    analyserNode.connect(ctx.destination);
  } catch {
    analyserNode = null;
  }
  return a as unknown as VoiceEl;
};
/** Test hook: swap the element factory. */
export function _setVoiceFactory(f: () => VoiceEl): void {
  make = f;
  player = null;
  turn = 0;
  overlaps = 0;
  active = null;
  gate = true;
  note = "idle";
}
export const voiceAnalyser = (): AnalyserNode | null => analyserNode;
export const voiceOverlapsBlocked = (): number => overlaps;
/** Page-wide sound switch. Closed: nothing new is fetched and the player is silent; a clip already playing runs on muted so timings hold. */
let gate = true;
export const voiceGateOpen = (): boolean => gate;
export function setVoiceGate(open: boolean): void {
  gate = open;
  if (player) player.muted = !open;
}
/** Listening volume for the page-wide player (0–1). Some devices (iPhone) only follow their own volume buttons and ignore it. */
let volume = 1;
export const voiceVolume = (): number => volume;
export function setVoiceVolume(v: number): void {
  volume = Math.min(1, Math.max(0, v));
  if (player) player.volume = volume;
}
/** What the listener is actually getting right now, for controls outside the broadcast: a sound switch must not claim sound while a line has no clip or the browser is blocking playback. */
export type VoiceNote = "idle" | "playing" | "missing" | "blocked";
let note: VoiceNote = "idle";
const noteSubs = new Set<() => void>();
export const voiceNote = (): VoiceNote => note;
export function setVoiceNote(n: VoiceNote): void {
  if (n !== note) {
    note = n;
    noteSubs.forEach((f) => f());
  }
}
export function onVoiceNote(f: () => void): () => void {
  noteSubs.add(f);
  return () => {
    noteSubs.delete(f);
  };
}
export const currentTurn = (): number => turn;

/** Call from the visitor's tap: browsers only let a page play sound after one, and Safari ties that permission to the player that was started in the tap. Plays a moment of silence on the one shared player. */
export function primeVoice(): void {
  if (typeof window === "undefined") return;
  if (!player) {
    player = make();
    player.volume = volume;
  }
  if (ctx?.state === "suspended") void ctx.resume().catch(() => {});
  if (note === "blocked") setVoiceNote("idle");
  if (active) return;
  const n = 800,
    b = new Uint8Array(44 + n),
    v = new DataView(b.buffer);
  const w = (o: number, t: string) => {
    for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i);
  };
  w(0, "RIFF");
  v.setUint32(4, 36 + n, true);
  w(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  w(36, "data");
  v.setUint32(40, n, true);
  b.fill(128, 44);
  const p = player;
  p.muted = true;
  p.src = URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  void p.play().catch(() => {});
}
/** Reserve the next turn; any earlier turn (playing or still loading) is cancelled immediately. */
export function nextTurn(): number {
  stopVoice();
  return ++turn;
}
export const isTurn = (t: number): boolean => t === turn;
/** Stop whatever is playing on the one player. */
export function stopVoice(): void {
  const p = player;
  if (!p) return;
  p.onended = null;
  p.onerror = null;
  try {
    p.pause();
  } catch {
    /* ignore */
  }
  const prev = active;
  active = null;
  try {
    prev?.stop();
  } catch {
    /* ignore */
  }
}
/** Play a clip for turn `t`. Resolves false (and plays nothing) if the turn has passed. */
export async function playVoice(t: number, src: string, onDone: () => void): Promise<boolean> {
  if (t !== turn) {
    overlaps++;
    return false;
  }
  if (!player) {
    player = make();
    player.volume = volume;
  }
  const p = player;
  stopVoice();
  if (ctx?.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      /* ignore */
    }
  }
  if (t !== turn) {
    overlaps++;
    return false;
  }
  let done = false;
  const end = () => {
    if (done || t !== turn) return;
    done = true;
    p.onended = null;
    p.onerror = null;
    active = null;
    onDone();
  };
  p.onended = end;
  p.onerror = end;
  p.muted = !gate;
  p.src = src;
  active = {
    token: ++next,
    stop: () => {
      done = true;
    },
  };
  try {
    await p.play();
  } catch {
    if (t === turn) {
      p.onended = null;
      p.onerror = null;
      active = null;
      setVoiceNote("blocked");
    }
    return false;
  }
  if (t !== turn) {
    try {
      p.pause();
    } catch {
      /* ignore */
    }
    overlaps++;
    return false;
  }
  setVoiceNote("playing");
  return true;
}
if (typeof window !== "undefined") {
  const halt = () => {
    turn++;
    stopVoice();
  };
  window.addEventListener("pagehide", halt);
}
