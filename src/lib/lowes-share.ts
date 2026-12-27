/** Wording and link for sharing an Aim High, Vote Lowe score. Pure, so the challenge rules are testable. */

export const GAME_SHARE_PATH = "/games/aim-high-vote-lowe";

export interface ScoreShare {
  score: number;
  won: boolean;
  stage: string;
  festive: boolean;
}

function outcome(s: ScoreShare) {
  return s.won ? "made it to Manchester!" : `reached ${s.stage}`;
}

/** Plain wording used for every network except X. */
export function scoreShareText(s: ScoreShare): string {
  return `I scored ${s.score} in Aim High, Vote Lowe on UKStats — ${outcome(s)}. Can you beat me?`;
}

/** X wording, as the owner dictated it: the plain line plus a tag-a-friend ask, naming the Christmas Edition while that edition is on. */
export function xScoreShareText(s: ScoreShare): string {
  return `I scored ${s.score} in Aim High, Vote Lowe${s.festive ? " on Christmas Edition" : ""} on UKStats — ${outcome(s)}. Can you beat me? Tag a friend who should try 👇`;
}

/** The shared link. The Christmas edition gets its own address so X builds a fresh preview card with the Christmas thumbnail rather than reusing the one it saved earlier. */
export function scoreSharePath(festive: boolean): string {
  return festive ? `${GAME_SHARE_PATH}?edition=christmas` : GAME_SHARE_PATH;
}
