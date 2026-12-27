import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Public leaderboards. The database functions list only players who chose to appear
 * (profiles.show_on_leaderboards) and can be run by the server alone, so visitors
 * never pick the query — they get nicknames and totals for consenting players only.
 */
export type QuizBoardRow = { player: string; total: number; games: number; best: number };
export type ArcadeBoardRow = { player: string; best: number; runs: number };

export async function readQuizBoard(
  game: string,
  since: string,
  until: string,
): Promise<QuizBoardRow[] | null> {
  const { data, error } = await supabaseAdmin.rpc("game_leaderboard", {
    _game: game,
    _since: since,
    _until: until,
    max_rows: 50,
  });
  if (error) {
    console.error("quiz board read failed:", error.message);
    return null;
  }
  return ((data ?? []) as QuizBoardRow[]).map((r) => ({
    player: r.player,
    total: Number(r.total),
    games: Number(r.games),
    best: r.best,
  }));
}

export async function readArcadeBoard(
  game: string,
  difficulty: string,
  since: string | null,
  until: string | null,
  max: number,
): Promise<ArcadeBoardRow[]> {
  const args: Record<string, unknown> = {
    _game: game,
    _difficulty: difficulty,
    _since: since,
    max_rows: max,
  };
  if (until) args["_until"] = until;
  const { data, error } = await supabaseAdmin.rpc("arcade_leaderboard", args as never);
  if (error) {
    console.error("arcade board read failed:", error.message);
    return [];
  }
  return ((data ?? []) as ArcadeBoardRow[]).map((r) => ({
    player: r.player,
    best: r.best,
    runs: Number(r.runs),
  }));
}

/** The prize board's leader: only scores the server computed by replaying the run, from players who chose to appear. */
export async function readArcadePrizeBoard(
  game: string,
  difficulty: string,
  since: string,
  until: string,
): Promise<ArcadeBoardRow[]> {
  const { data, error } = await supabaseAdmin.rpc("arcade_prize_board", {
    _game: game,
    _difficulty: difficulty,
    _since: since,
    _until: until,
    max_rows: 1,
  } as never);
  if (error) {
    console.error("arcade prize board read failed:", error.message);
    return [];
  }
  return ((data ?? []) as ArcadeBoardRow[]).map((r) => ({
    player: r.player,
    best: r.best,
    runs: Number(r.runs),
  }));
}
