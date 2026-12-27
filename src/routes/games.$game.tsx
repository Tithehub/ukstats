import { createFileRoute, notFound } from "@tanstack/react-router";
import { useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getGameRound } from "@/lib/games.functions";
import { GameShell } from "@/components/games/GameShell";
import { PracticeGame } from "@/components/games/PracticeGame";
import { GAME_DEFS } from "@/lib/games";

const META = {
  "higher-or-lower": "Two countries, one figure. Pick the higher one.",
  "guess-the-number": "Pick the right figure from four real published values.",
  "rank-the-world": "Spot the highest or lowest of four countries.",
  "guess-the-flag": "Spot the country from its national flag — four choices each time.",
  "english-history": "Kings, queens, battles and turning points — four choices each time.",
  "world-knowledge":
    "Capitals, geography, inventions and major world events — four choices each time.",
} as const;
type WorldGame = keyof typeof META;
const isWorldGame = (g: string): g is WorldGame => g in META;
const isQuiz = (g: string): g is "english-history" | "world-knowledge" =>
  g === "english-history" || g === "world-knowledge";

export const Route = createFileRoute("/games/$game")({
  loader: ({ params }) => {
    if (!isWorldGame(params.game)) throw notFound();
    return null;
  },
  head: ({ params }) => {
    const g = isWorldGame(params.game) ? params.game : null;
    const t = `${g ? GAME_DEFS[g].title : "Game"} — free stats game | UKStats`;
    const d = g ? META[g] : "Free statistics game.";
    return {
      meta: [
        { title: t },
        { name: "description", content: d },
        { property: "og:title", content: t },
        { property: "og:description", content: d },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        {
          property: "og:image",
          content: `https://ukstats.co.uk/og/games-${({ "higher-or-lower": "higher-lower", "guess-the-number": "guess", "rank-the-world": "rank", "guess-the-flag": "flag", "english-history": "english-history", "world-knowledge": "world-knowledge" } as Record<string, string>)[params.game] ?? "daily"}.jpg`,
        },
        {
          name: "twitter:image",
          content: `https://ukstats.co.uk/og/games-${({ "higher-or-lower": "higher-lower", "guess-the-number": "guess", "rank-the-world": "rank", "guess-the-flag": "flag", "english-history": "english-history", "world-knowledge": "world-knowledge" } as Record<string, string>)[params.game] ?? "daily"}.jpg`,
        },
      ],
    };
  },
  component: Page,
  notFoundComponent: () => (
    <GameShell gate={false}>
      <p className="mt-6">That game doesn't exist.</p>
    </GameShell>
  ),
});

function Page() {
  const game = Route.useParams().game as WorldGame;
  // Rounds come from the server for signed-in players only; nothing playable is sent to visitors without an account.
  const fetchRound = useServerFn(getGameRound);
  const load = useCallback(
    (seed: string) => fetchRound({ data: { game, seed } }),
    [game, fetchRound],
  );
  const note = isQuiz(game)
    ? "Free to play. Questions come from a fixed, checked list of well-documented facts, each with a reference link — nothing is generated while you play."
    : undefined;
  return (
    <GameShell {...(note ? { note } : {})}>
      <PracticeGame
        key={game}
        game={game}
        title={GAME_DEFS[game].title}
        blurb={`${META[game]} 10 questions`}
        load={load}
        unavailable={false}
      />
    </GameShell>
  );
}
