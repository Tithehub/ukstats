import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DIFFICULTIES, EARLIER_LEVELS, maxPlausibleScore, type Difficulty } from "./lowes-mission";

import { parseArcadeProof, replayArcade, REPLAY_VERSION, type ArcadeProof } from "./arcade-replay";

const GAME = "aim-high-vote-lowe";
/** A run's score must be claimed within this long of the run starting. */
export const RUN_MAX_SECONDS = 1800;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** A new run replaces today's saved best only when it scores higher. */
export function shouldReplace(existing: number | null, next: number): boolean {
  return existing === null || next > existing;
}

/** Seconds the server itself measured between a run starting and its score arriving; null when the run is too old or the clock is wrong. */
export function runSeconds(startedAt: string, nowMs: number): number | null {
  const secs = (nowMs - Date.parse(startedAt)) / 1000;
  return Number.isFinite(secs) && secs >= 0 && secs <= RUN_MAX_SECONDS ? Math.floor(secs) : null;
}

/** Whether a score fits a run of that server-measured length. */
export function scoreAllowed(
  difficulty: Difficulty,
  score: number,
  startedAt: string,
  nowMs: number,
  festive = false,
): boolean {
  const secs = runSeconds(startedAt, nowMs);
  return (
    secs !== null &&
    Number.isInteger(score) &&
    score >= 0 &&
    score <= maxPlausibleScore(difficulty, secs, festive)
  );
}

/** Starts a server-timed run. A score can only be saved against a run started here. */
export const startArcadeRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { difficulty: Difficulty }) => {
    if (!DIFFICULTIES.includes(d?.difficulty)) throw new Error("Bad level");
    return { difficulty: d.difficulty };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("arcade_runs")
      .delete()
      .eq("user_id", context.userId)
      .lt("started_at", new Date(Date.now() - RUN_MAX_SECONDS * 2000).toISOString());
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]! % 2147483648;
    const { readGameEdition } = await import("./game-edition.server");
    const festive = (await readGameEdition()) === "christmas";
    const { data: row, error } = await supabaseAdmin
      .from("arcade_runs")
      .insert({
        user_id: context.userId,
        game: GAME,
        difficulty: data.difficulty,
        replay_seed: seed,
        replay_festive: festive,
        replay_version: REPLAY_VERSION,
      })
      .select("id")
      .single();
    return error || !row
      ? { ok: false as const }
      : { ok: true as const, runId: row.id as string, seed, festive };
  });

/** Saves only the score produced by replaying a signed-in, single-use server-seeded run. */
export const submitArcadeScore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { runId: string } & ArcadeProof) => {
    if (typeof d?.runId !== "string" || !UUID.test(d.runId)) throw new Error("Bad run");
    return { runId: d.runId, ...parseArcadeProof(d) };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Claim the run: it must belong to the caller and can be used once.
    const { data: run } = await supabaseAdmin
      .from("arcade_runs")
      .update({ used_at: new Date().toISOString() })
      .eq("id", data.runId)
      .eq("user_id", context.userId)
      .eq("game", GAME)
      .is("used_at", null)
      .select("difficulty, started_at, replay_seed, replay_festive, replay_version")
      .maybeSingle();
    if (!run)
      return {
        ok: false as const,
        error: "That run couldn't be checked, so the score wasn't saved.",
      };
    const difficulty = run.difficulty as Difficulty;
    if (!DIFFICULTIES.includes(difficulty))
      return {
        ok: false as const,
        error: "That run couldn't be checked, so the score wasn't saved.",
      };
    const now = Date.now();
    const seconds = runSeconds(run.started_at, now);
    const computed =
      run.replay_version === REPLAY_VERSION &&
      run.replay_seed !== null &&
      run.replay_festive !== null
        ? replayArcade(
            Number(run.replay_seed),
            difficulty,
            run.replay_festive,
            data,
            now - Date.parse(run.started_at),
          )
        : null;
    if (seconds === null || computed === null)
      return {
        ok: false as const,
        error: "That run couldn't be verified, so the score wasn't saved.",
      };
    const { londonDate } = await import("./daily");
    const day = londonDate();
    const { data: row } = await supabaseAdmin
      .from("arcade_scores")
      .select("id, score, replay_verified")
      .eq("user_id", context.userId)
      .eq("game", GAME)
      .eq("difficulty", difficulty)
      .eq("day", day)
      .maybeSingle();
    const prev = row ? (row.score as number) : null;
    // An older unchecked score for the day is always replaced by a checked one, so it cannot block a real run.
    if (row?.replay_verified === true && !shouldReplace(prev, computed))
      return { ok: true as const, improved: false, best: prev as number };
    const { error } = row
      ? await supabaseAdmin
          .from("arcade_scores")
          .update({ score: computed, seconds, replay_verified: true })
          .eq("id", row.id)
      : await supabaseAdmin
          .from("arcade_scores")
          .insert({
            user_id: context.userId,
            game: GAME,
            difficulty,
            score: computed,
            seconds,
            replay_verified: true,
            day,
          });
    return error
      ? { ok: false as const, error: "Couldn't save your score." }
      : { ok: true as const, improved: true, best: computed };
  });

/** Boards that can be shown: the current level and the earlier saved ones. */
export function isBoard(b: unknown): b is string {
  return typeof b === "string" && ([...DIFFICULTIES, ...EARLIER_LEVELS] as string[]).includes(b);
}

/** The public Aim High board: only players who chose to appear, plus the top of the prize board inside the prize dates. */
export const getArcadeLeaderboard = createServerFn({ method: "POST" })
  .inputValidator((d: { board: string; range: "today" | "week" | "all" }) => {
    if (!isBoard(d?.board)) throw new Error("Bad level");
    return {
      board: d.board,
      range: d?.range === "today" || d?.range === "week" ? d.range : ("all" as const),
    };
  })
  .handler(async ({ data }) => {
    const { londonDate } = await import("./daily");
    const { readArcadeBoard, readArcadePrizeBoard } = await import("./leaderboards.server");
    const { PRIZE_END, PRIZE_LEVEL, PRIZE_START } = await import("./christmas-prize");
    const today = londonDate();
    const s = new Date(today + "T12:00:00Z");
    if (data.range === "week") s.setUTCDate(s.getUTCDate() - 6);
    const since = data.range === "all" ? null : s.toISOString().slice(0, 10);
    const [rows, top] = await Promise.all([
      readArcadeBoard(GAME, data.board, since, null, 20),
      readArcadePrizeBoard(GAME, PRIZE_LEVEL, PRIZE_START, PRIZE_END),
    ]);
    return { rows, top: top[0] ?? null };
  });
