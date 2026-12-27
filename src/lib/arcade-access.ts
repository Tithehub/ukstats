/** Guest runs are local practice; only server-issued runs can submit verified scores. */
export type PlayableArcadeRun = {
  runId: string;
  seed: number;
  festive: boolean;
  guest?: boolean;
};

export function guestArcadeRun(seed: number, festive: boolean): PlayableArcadeRun {
  return { runId: `guest-${seed}`, seed, festive, guest: true };
}

export function canSubmitArcadeRun(signedIn: boolean, run: PlayableArcadeRun | null): boolean {
  return signedIn && run !== null && run.guest !== true;
}
