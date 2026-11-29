import { useQuery } from "@tanstack/react-query";
import classic from "@/assets/games/aim-high-vote-lowe.jpg";
import christmas from "@/assets/games/aim-high-vote-lowe-christmas.jpg";
import { gameEditionQuery } from "@/lib/game-edition.functions";
import { DEFAULT_EDITION } from "@/lib/game-edition";

/** The Aim High, Vote Lowe thumbnail for the edition that is switched on. */
export function useAimHighThumb(): string {
  const edition = useQuery(gameEditionQuery).data?.edition ?? DEFAULT_EDITION;
  return edition === "christmas" ? christmas : classic;
}
