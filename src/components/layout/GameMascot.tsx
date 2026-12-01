import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import classic from "@/assets/games/lowe-mascot.webp";
import christmas from "@/assets/games/lowe-mascot-christmas.webp";
import homeChristmas from "@/assets/games/lowe-home-christmas-mascot.webp.asset.json";
import { gameEditionQuery } from "@/lib/game-edition.functions";
import { DEFAULT_EDITION } from "@/lib/game-edition";

/** Large flying-hero mascot pinned bottom-left on every device; links to the parody arcade game. Hidden on full-screen surfaces and on the game itself, and can be dismissed until the next page load. */
export function GameMascot() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [hidden, setHidden] = useState(false);
  // Father Christmas hat while the Christmas edition is switched on.
  const festive = (useQuery(gameEditionQuery).data?.edition ?? DEFAULT_EDITION) === "christmas";
  if (hidden) return null;
  if (/^\/(globe|embed|widget|s\/|p\/|\w+\/embed)/.test(path) || path.includes("/broadcast") || path.includes("/embed/") || path.startsWith("/games/aim-high-vote-lowe")) return null;
  return (
    <div className="pointer-events-none fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-1 z-30 w-[clamp(200px,45vw,380px)] md:bottom-3 md:left-3">
      <Link to="/games/aim-high-vote-lowe" aria-label="Play Aim High, Vote Lowe — free parody arcade game" title="Play Aim High, Vote Lowe" className="game-mascot pointer-events-auto block rounded-xl focus-visible:outline-2 focus-visible:outline-electric">
        <img src={festive ? (path === "/" ? homeChristmas.url : christmas) : classic} alt="" width={640} height={festive ? 713 : 593} loading="lazy" className="game-mascot-img h-auto w-full object-contain drop-shadow-xl" />
      </Link>
      <button type="button" onClick={() => setHidden(true)} aria-label="Hide the Aim High, Vote Lowe character" className="pointer-events-auto absolute right-1 top-1 grid size-8 place-items-center rounded-full border border-border bg-background/90 text-foreground shadow-sm hover:bg-muted">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
