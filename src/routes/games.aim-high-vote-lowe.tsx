import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { gameEditionQuery } from "@/lib/game-edition.functions";
import { GameShell } from "@/components/games/GameShell";
import { lazy, Suspense } from "react";
const LowesMission = lazy(() =>
  import("@/components/games/LowesMission").then((m) => ({ default: m.LowesMission })),
);
import { ChristmasPrizeNotice } from "@/components/games/ChristmasPrizeNotice";

const T = "Aim High, Vote Lowe — London to Manchester arcade game | UKStats";
const XMAS_T = "AIM HIGH VOTE LOWE: Christmas Edition | Free arcade game | UKStats";
const XMAS_D =
  "Play the free Christmas Edition of AIM HIGH VOTE LOWE. Fly from London to Manchester, beat your mates' scores and share your result.";
const D =
  "A free parody arcade game: fly caped RUPERT AIM HIGH VOTE LOWE from London to Manchester, enjoy a gentle start that gets harder the further you go, rip cartoon TV licences for bonuses and defeat Andy Birdman and the MASTERMIND.";

export const Route = createFileRoute("/games/aim-high-vote-lowe")({
  // Shared score links carry ?edition=christmas; it only changes the page wording.
  validateSearch: (s: Record<string, unknown>): { edition?: "christmas" } =>
    s["edition"] === "christmas" ? { edition: "christmas" } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(gameEditionQuery),
  head: ({ loaderData, match }) => {
    const xmasLink = match.search.edition === "christmas";
    const title = xmasLink ? XMAS_T : T;
    const description = xmasLink ? XMAS_D : D;
    const OG = `https://ukstats.co.uk/og/games-aim-high-vote-lowe${xmasLink || loaderData?.edition === "christmas" ? "-christmas.jpg?v=2" : ".jpg"}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { property: "og:image", content: OG },
        { name: "twitter:image", content: OG },
      ],
      links: [{ rel: "canonical", href: "https://ukstats.co.uk/games/aim-high-vote-lowe" }],
    };
  },
  errorComponent: () => (
    <main className="p-8">The game is unavailable right now. Please try again.</main>
  ),
  notFoundComponent: () => <main className="p-8">Game not found.</main>,
  component: Page,
});

function Page() {
  const festive = useSuspenseQuery(gameEditionQuery).data.edition === "christmas";
  const xmasLink = Route.useSearch().edition === "christmas";
  return (
    <GameShell
      gate={false}
      {...(xmasLink ? { title: "AIM HIGH VOTE LOWE: Christmas Edition" } : {})}
      note="Parody game. Characters and licence encounters are fictional cartoon caricatures, not endorsed by anyone shown. Game points are not statistics; the separate background banner shows sourced figures. New signed-in runs are replay-checked before saving to the arcade leaderboard. Older scores remain unverified."
    >
      {xmasLink ? null : (
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">
          Aim High, Vote Lowe{festive ? " — Christmas edition" : ""}
        </h1>
      )}
      <p className="mt-1 text-night-muted">
        From 10 Downing Street to Manchester — collect votes, blast the politicians off screen, send
        the Prime Minister running.
      </p>
      <p className="mt-2 text-sm text-night-muted">
        Play immediately — no account needed. Signing in is optional for saving verified leaderboard
        scores.
      </p>
      <ChristmasPrizeNotice />
      <ClientOnly
        fallback={<div className="mt-4 aspect-[16/9] w-full rounded-lg bg-night-panel" />}
      >
        <Suspense fallback={<p role="status">Loading game…</p>}>
          <LowesMission festive={festive} />
        </Suspense>
      </ClientOnly>
    </GameShell>
  );
}
