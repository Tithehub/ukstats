import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { gameEditionQuery } from "@/lib/game-edition.functions";
import { DEFAULT_EDITION } from "@/lib/game-edition";
import { londonDay } from "@/lib/christmas-prize";

/** Today's London date, read after hydration so the server and browser never disagree around midnight. */
export function useLondonDay(): string | null {
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => {
    setDay(londonDay());
  }, []);
  return day;
}
export function useFestive(): boolean {
  return (useQuery(gameEditionQuery).data?.edition ?? DEFAULT_EDITION) === "christmas";
}
