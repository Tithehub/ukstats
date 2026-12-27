/** The Big Christmas Present Prize for Aim High, Vote Lowe. Pure dates and rules; nothing here sends a prize — the owner awards it by hand. */

/** Board the prize is decided on: the single-level game. */
export const PRIZE_LEVEL = "journey";
/** London days, inclusive. The board started empty on the first day. */
export const PRIZE_START = "2026-11-29";
export const PRIZE_END = "2026-12-25";
export const PRIZE_NAME = "Big Christmas Present Prize";
export const PRIZE_ITEMS = [
  "A shout-out from @ukstatsglobal and a free UKStats Christmas sponsor slot",
  "A mystery Christmas present from UKStats",
  "The Christmas Champion badge on the leaderboard",
] as const;
export const PRIZE_RULES =
  "One winner: the top of the leaderboard at the end of 25 December (London time). Only players who have chosen to appear on the leaderboard can win. A tie goes to the score set on the earlier day. Only scores the site has checked by replaying the game count; older unchecked scores stay on the board but cannot win. The winner is contacted through their UKStats account email. The sponsor slot follows the normal sponsor approval and banned categories.";

/** Today's date in London as YYYY-MM-DD. */
export function londonDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
/** Scores set on this London day still count. */
export function prizeOpen(day: string): boolean {
  return day >= PRIZE_START && day <= PRIZE_END;
}
export function prizeClosed(day: string): boolean {
  return day > PRIZE_END;
}
/** Whole days left including today; 0 once it has closed. */
export function prizeDaysLeft(day: string): number {
  if (!prizeOpen(day)) return 0;
  return (
    Math.round(
      (Date.parse(`${PRIZE_END}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000,
    ) + 1
  );
}

export type PrizeRow = {
  user_id: string;
  score: number;
  day: string;
  difficulty?: string;
  /** True only for a score the server computed by replaying the run. */ replay_verified?: boolean;
};
/** The leader (and, once closed, the winner): highest replay-verified score inside the prize dates; a tie goes to the earlier day. A score the server did not compute itself can never win. */
export function prizeLeader(rows: PrizeRow[]): PrizeRow | null {
  let top: PrizeRow | null = null;
  for (const r of rows) {
    if (
      r.replay_verified !== true ||
      (r.difficulty ?? PRIZE_LEVEL) !== PRIZE_LEVEL ||
      !prizeOpen(r.day)
    )
      continue;
    if (!top || r.score > top.score || (r.score === top.score && r.day < top.day)) top = r;
  }
  return top;
}
