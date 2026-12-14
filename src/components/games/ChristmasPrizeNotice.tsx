import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { gameEditionQuery } from "@/lib/game-edition.functions";
import { DEFAULT_EDITION } from "@/lib/game-edition";
import {
  londonDay,
  prizeClosed,
  prizeDaysLeft,
  PRIZE_ITEMS,
  PRIZE_NAME,
  PRIZE_RULES,
} from "@/lib/christmas-prize";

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

/** Announces the Christmas prize while the Christmas edition is on. `compact` is the one-line version for cards. */
export function ChristmasPrizeNotice({
  compact = false,
  champion,
}: {
  compact?: boolean;
  champion?: string | null;
}) {
  const festive = useFestive();
  const day = useLondonDay();
  if (!festive) return null;
  const closed = day ? prizeClosed(day) : false;
  const left = day ? prizeDaysLeft(day) : 0;
  const countdown = closed
    ? "The prize has closed."
    : left > 1
      ? `${left} days left.`
      : left === 1
        ? "Last day today!"
        : "";
  if (compact)
    return (
      <p className="mt-2 text-sm font-medium">
        🎁 {PRIZE_NAME}:{" "}
        {closed && champion
          ? `Christmas Champion — ${champion}.`
          : `top of the leaderboard on 25 December wins. ${countdown}`}
      </p>
    );
  return (
    <section
      aria-label={PRIZE_NAME}
      className="mt-4 rounded-lg border border-electric-soft bg-night-panel p-4"
    >
      <h2 className="text-lg font-semibold">🎁 {PRIZE_NAME}</h2>
      {closed ? (
        <p className="mt-1 text-sm">
          {champion ? (
            <>
              Christmas Champion: <strong>{champion}</strong>. Congratulations!
            </>
          ) : (
            "The prize has closed. The Christmas Champion is being confirmed."
          )}
        </p>
      ) : (
        <p className="mt-1 text-sm">
          Be top of the leaderboard at the end of 25 December and win all three.{" "}
          <strong>{countdown}</strong>
        </p>
      )}
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
        {PRIZE_ITEMS.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-night-muted">{PRIZE_RULES}</p>
    </section>
  );
}
