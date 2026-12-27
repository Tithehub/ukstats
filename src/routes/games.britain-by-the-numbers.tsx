import { createFileRoute } from "@tanstack/react-router";
import { useCallback } from "react";
import { GameShell } from "@/components/games/GameShell";
import { PracticeGame } from "@/components/games/PracticeGame";
import { useServerFn } from "@tanstack/react-start";
import { getGameRound } from "@/lib/games.functions";

const T = "Britain by the Numbers — UK stats game | UKStats";
const D =
  "How well do you know Britain? Compare councils on house prices, pay, crime, age and life satisfaction — real ONS, Land Registry and police figures. Free.";

export const Route = createFileRoute("/games/britain-by-the-numbers")({
  head: () => ({
    meta: [
      { title: T },
      { name: "description", content: D },
      { property: "og:title", content: T },
      { property: "og:description", content: D },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "https://ukstats.co.uk/og/games-britain.jpg" },
      { name: "twitter:image", content: "https://ukstats.co.uk/og/games-britain.jpg" },
    ],
  }),
  component: Page,
});

function Page() {
  // Rounds come from the server for signed-in players only.
  const fetchRound = useServerFn(getGameRound);
  const load = useCallback(
    (seed: string) => fetchRound({ data: { game: "britain-by-the-numbers", seed } }),
    [fetchRound],
  );
  return (
    <GameShell note="Free to play. Every answer is a council figure exactly as published by ONS, HM Land Registry (UK HPI) or the police recorded-crime tables, with its source shown — nothing is estimated or made up.">
      <PracticeGame
        game="britain-by-the-numbers"
        title="Britain by the Numbers"
        blurb="Councils head to head on house prices, pay, crime, age and life satisfaction. 10 questions"
        load={load}
        unavailable={false}
      />
    </GameShell>
  );
}
