import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { gameEditionQuery } from "@/lib/game-edition.functions";
import { GameShell } from "@/components/games/GameShell";
import { LowesMission } from "@/components/games/LowesMission";
import { ChristmasPrizeNotice } from "@/components/games/ChristmasPrizeNotice";

const T = "Aim High, Vote Lowe — London to Manchester arcade game | UKStats";
const D = "A free parody arcade game: fly caped RUPERT AIM HIGH VOTE LOWE from London to Manchester, enjoy a gentle start that gets harder the further you go, rip cartoon TV licences for bonuses and defeat Andy Birdman and the MASTERMIND.";

export const Route = createFileRoute("/games/aim-high-vote-lowe")({
  loader: ({ context }) => context.queryClient.ensureQueryData(gameEditionQuery),
  head: ({ loaderData }) => { const OG = `https://ukstats.co.uk/og/games-aim-high-vote-lowe${loaderData?.edition === "christmas" ? "-christmas.jpg?v=2" : ".jpg"}`; return { meta: [{ title: T }, { name: "description", content: D }, { property: "og:title", content: T }, { property: "og:description", content: D }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { property: "og:image", content: OG }, { name: "twitter:image", content: OG }], links: [{ rel: "canonical", href: "https://ukstats.co.uk/games/aim-high-vote-lowe" }] }; },
  errorComponent: () => <main className="p-8">The game is unavailable right now. Please try again.</main>,
  notFoundComponent: () => <main className="p-8">Game not found.</main>,
  component: Page,
});

function Page() {
  const festive = useSuspenseQuery(gameEditionQuery).data.edition === "christmas";
  return (
    <GameShell note="Parody game. Characters and licence encounters are fictional cartoon caricatures, not endorsed by anyone shown. Game points are not statistics; the separate background banner shows sourced figures. Signed-in runs can save to the arcade leaderboard, where scores are labelled unchecked.">
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Aim High, Vote Lowe{festive ? " — Christmas edition" : ""}</h1>
      <p className="mt-1 text-night-muted">From 10 Downing Street to Manchester — collect votes, blast the politicians off screen, send the Prime Minister running.</p>
      <ChristmasPrizeNotice />
      <ClientOnly fallback={<div className="mt-4 aspect-[16/9] w-full rounded-lg bg-night-panel" />}>
        <LowesMission festive={festive} />
      </ClientOnly>
    </GameShell>
  );
}
