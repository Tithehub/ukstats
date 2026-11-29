import { Link } from "@tanstack/react-router";
import mascot from "@/assets/games/lowe-mascot.webp";

/** Small flying-hero mascot in the header that takes visitors to the parody arcade game. On phones it lives in the bottom bar instead, so it never crowds the site name. */
export function GameMascot() {
  return (
    <Link to="/games/aim-high-vote-lowe" aria-label="Play Aim High, Vote Lowe — free parody arcade game" title="Play Aim High, Vote Lowe" className="game-mascot grid size-10 shrink-0 place-items-center rounded-md hover:bg-muted max-md:hidden">
      <img src={mascot} alt="" width={40} height={36} className="game-mascot-img h-9 w-10 object-contain" />
    </Link>
  );
}
