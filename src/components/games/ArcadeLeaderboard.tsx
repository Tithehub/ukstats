import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getArcadeLeaderboard } from "@/lib/arcade.functions";
import { LeaderboardConsent } from "./Leaderboard";
import { EARLIER_LEVELS, LEVELS } from "@/lib/lowes-mission";
import { PRIZE_LEVEL, prizeClosed } from "@/lib/christmas-prize";
import { ChristmasPrizeNotice } from "./ChristmasPrizeNotice";
import { useFestive, useLondonDay } from "./christmas-prize-hooks";

type Row = { player: string; best: number; runs: number };
const GAME = "aim-high-vote-lowe";
const RANGES = [
  ["today", "Today"],
  ["week", "This week"],
  ["all", "All time"],
] as const;
type Range = (typeof RANGES)[number][0];
type Board = typeof PRIZE_LEVEL | (typeof EARLIER_LEVELS)[number];

export function ArcadeLeaderboard({ refresh = 0 }: { refresh?: number }) {
  const [board, setBoard] = useState<Board>(PRIZE_LEVEL);
  const [range, setRange] = useState<Range>("all");
  const [rows, setRows] = useState<Row[] | null>(null);
  /** Top of the prize board inside the prize dates: the leader now, the Christmas Champion once it has closed. */
  const [top, setTop] = useState<Row | null>(null);
  const [tick, setTick] = useState(0);
  const festive = useFestive();
  const day = useLondonDay();
  const closed = day ? prizeClosed(day) : false;
  const load = useServerFn(getArcadeLeaderboard);
  useEffect(() => {
    let live = true;
    setRows(null);
    load({ data: { board, range } })
      .then((r) => {
        if (live) {
          setRows(r.rows);
          setTop(r.top);
        }
      })
      .catch(() => {
        if (live) setRows([]);
      });
    return () => {
      live = false;
    };
  }, [board, range, refresh, tick, load]);
  const btn = (on: boolean) =>
    `rounded-md px-3 py-1 text-sm ${on ? "bg-primary text-primary-foreground" : "border border-night-line"}`;
  const earlier = board !== PRIZE_LEVEL;
  const badge = (r: Row) =>
    festive && !earlier && top && r.player === top.player && r.best === top.best ? (
      <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
        {closed ? "🎄 Christmas Champion" : "🎁 Prize leader"}
      </span>
    ) : null;
  return (
    <section className="rounded-lg border border-night-line bg-night-panel p-4">
      <h2 className="text-lg font-semibold">Aim High, Vote Lowe leaderboard</h2>
      <p className="text-xs text-night-muted">
        One game, one board. New runs are replay-checked; older scores remain unverified. Arcade
        points are not part of the Overall board.
      </p>
      <ChristmasPrizeNotice compact champion={closed ? (top?.player ?? null) : null} />
      <div className="mt-3 flex flex-wrap gap-2">
        {RANGES.map(([k, l]) => (
          <button
            key={k}
            className={btn(range === k)}
            aria-pressed={range === k}
            onClick={() => setRange(k)}
          >
            {l}
          </button>
        ))}
      </div>
      {earlier && (
        <p className="mt-3 text-sm font-medium">
          Earlier {LEVELS[board].label} level — kept for the record, not part of the prize.
        </p>
      )}
      {rows === null ? (
        <p className="mt-3 text-sm text-night-muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-sm text-night-muted">
          No players on this board yet — be the first.
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-night-line text-sm">
          {rows.map((r, i) => (
            <li key={i} className="flex justify-between py-1.5">
              <span>
                {i + 1}. {r.player}
                {badge(r)}
              </span>
              <span className="font-mono">{r.best}</span>
            </li>
          ))}
        </ol>
      )}
      <LeaderboardConsent onChange={() => setTick((t) => t + 1)} />
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-night-line pt-3 text-xs text-night-muted">
        <span>Earlier levels:</span>
        {EARLIER_LEVELS.map((d) => (
          <button
            key={d}
            className={btn(board === d)}
            aria-pressed={board === d}
            onClick={() => setBoard(d)}
          >
            {LEVELS[d].label}
          </button>
        ))}
        {earlier && (
          <button className={btn(false)} onClick={() => setBoard(PRIZE_LEVEL)}>
            Back to the current board
          </button>
        )}
      </div>
    </section>
  );
}
