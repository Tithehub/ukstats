/** Wording and link for sharing an Aim High, Vote Lowe score. Pure, so the challenge rules are testable. */

export const GAME_SHARE_PATH = "/games/aim-high-vote-lowe";
export const CHALLENGE_HANDLE = "@ukstatsglobal";

export interface ScoreShare { score: number; won: boolean; stage: string; festive: boolean }

function outcome(s: ScoreShare) {
  return s.won ? "made it to Manchester!" : `reached ${s.stage}`;
}

/** Plain wording used for every network except X. */
export function scoreShareText(s: ScoreShare): string {
  return `I scored ${s.score} in Aim High, Vote Lowe on UKStats — ${outcome(s)}. Can you beat me?`;
}

/** X wording: tag a mate and a beat-my-score challenge; the festive prize (a shout-out plus a Christmas sponsor slot, the owner's choice) is offered only during the Christmas edition. */
export function xScoreShareText(s: ScoreShare): string {
  const game = s.festive ? "Aim High, Vote Lowe: Christmas Edition" : "Aim High, Vote Lowe";
  const prize = s.festive ? ` Top score shared by Christmas Day wins a shout-out from ${CHALLENGE_HANDLE} + a UKStats Christmas sponsor slot.` : "";
  return `${s.festive ? "🎄 " : ""}I scored ${s.score} in ${game} — ${outcome(s)}. Tag a mate who can't beat my score 👇${prize} #BeatMyScore`;
}

/** The shared link. The Christmas edition gets its own address so X builds a fresh preview card with the Christmas thumbnail rather than reusing the one it saved earlier. */
export function scoreSharePath(festive: boolean): string {
  return festive ? `${GAME_SHARE_PATH}?edition=christmas` : GAME_SHARE_PATH;
}
