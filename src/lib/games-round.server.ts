import * as g from "./games";

/** Builds a game's questions on the server from the published data. Used both to hand a signed-in player their round and to re-score it. */
export async function buildRound(
  game: g.GameId,
  seed: string,
  day: string,
): Promise<{ qs: g.Question[] } | { error: string }> {
  if (game === "english-history" || game === "world-knowledge")
    return { qs: (await import("./quiz.server")).quizRound(game, seed) };
  if (game === "britain-by-the-numbers") {
    const { loadPlaces } = await import("./places.server");
    const places = await loadPlaces();
    if (!places?.places.length) return { error: "UK figures are unavailable right now." };
    return { qs: g.britainRound(places, seed) };
  }
  const { loadWorld } = await import("./world.server");
  const world = await loadWorld();
  if (!world) return { error: "World figures are unavailable right now." };
  if (game === "daily-5") return { qs: g.dailyRound(world, day) };
  if (game === "guess-the-flag") return { qs: g.flagRound(world, seed) };
  return { qs: g.makeRound(world, [...g.GAME_DEFS[game].kinds], `${game}-${seed}`) };
}
