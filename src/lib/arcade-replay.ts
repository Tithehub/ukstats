import { newGame, step, score, type Difficulty } from "./lowes-mission";
export const REPLAY_VERSION = 1;
export const FRAME_SECONDS = 1 / 60;
export const MAX_FRAMES = 1800 * 60;
export type ArcadeInput = [number, number];
export interface ArcadeProof {
  frames: number;
  inputs: ArcadeInput[];
}
/** Sparse frame inputs only; no caller-provided scores, physics, seeds or edition. */
export function parseArcadeProof(d: ArcadeProof): ArcadeProof {
  if (
    !Number.isInteger(d?.frames) ||
    d.frames < 1 ||
    d.frames > MAX_FRAMES ||
    !Array.isArray(d.inputs) ||
    d.inputs.length > 12_000
  )
    throw new Error("Invalid replay");
  let prev = -1;
  for (const input of d.inputs) {
    if (
      !Array.isArray(input) ||
      input.length !== 2 ||
      !Number.isInteger(input[0]) ||
      input[0] <= prev ||
      input[0] >= d.frames ||
      ![1, 2, 3].includes(input[1])
    )
      throw new Error("Invalid replay");
    prev = input[0];
  }
  return { frames: d.frames, inputs: d.inputs };
}
/** Re-create the whole game from the server's seed; score only completed, real-time-bounded runs. */
export function replayArcade(
  seed: number,
  difficulty: Difficulty,
  festive: boolean,
  proof: ArcadeProof,
  elapsedMs: number,
): number | null {
  if (
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    !Number.isFinite(elapsedMs) ||
    elapsedMs < 0 ||
    elapsedMs > 1800_000 ||
    proof.frames * FRAME_SECONDS * 1000 > elapsedMs + 1000
  )
    return null;
  let state = newGame(seed, difficulty, festive),
    cursor = 0;
  for (let frame = 0; frame < proof.frames; frame++) {
    if (state.over) return null;
    const input = proof.inputs[cursor];
    const mask = input && input[0] === frame ? (cursor++, input[1]) : 0;
    state = step(state, FRAME_SECONDS, !!(mask & 1), !!(mask & 2));
  }
  return state.over ? score(state) : null;
}
