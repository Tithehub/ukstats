import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { EARLIER_LEVELS, LEVELS } from "@/lib/lowes-mission";
import { PRIZE_END, PRIZE_LEVEL, PRIZE_START, prizeClosed } from "@/lib/christmas-prize";
import { ChristmasPrizeNotice, useFestive, useLondonDay } from "./ChristmasPrizeNotice";

type Row = { player: string; best: number; runs: number };
const GAME = "aim-high-vote-lowe";
const RANGES = [["today", "Today"], ["week", "This week"], ["all", "All time"]] as const;
type Range = (typeof RANGES)[number][0];
type Board = typeof PRIZE_LEVEL | (typeof EARLIER_LEVELS)[number];

function since(r: Range) {
  if (r === "all") return null;
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/London" }));
  if (r === "week") d.setDate(d.getDate() - 6);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function ArcadeLeaderboard({ refresh = 0 }: { refresh?: number }) {
  const [board, setBoard] = useState<Board>(PRIZE_LEVEL);
  const [range, setRange] = useState<Range>("all");
  const [rows, setRows] = useState<Row[] | null>(null);
  /** Top of the prize board inside the prize dates: the leader now, the Christmas Champion once it has closed. */
  const [top, setTop] = useState<Row | null>(null);
  const festive = useFestive();
  const day = useLondonDay();
  const closed = day ? prizeClosed(day) : false;
  useEffect(() => {
    let live = true; setRows(null);
    supabase.rpc("arcade_leaderboard", { _game: GAME, _difficulty: board, _since: since(range) as string, max_rows: 20 })
      .then(({ data }) => { if (live) setRows((data ?? []) as Row[]); });
    return () => { live = false; };
  }, [board, range, refresh]);
  useEffect(() => {
    let live = true;
    supabase.rpc("arcade_leaderboard", { _game: GAME, _difficulty: PRIZE_LEVEL, _since: PRIZE_START, max_rows: 1, _until: PRIZE_END })
      .then(({ data }) => { if (live) setTop(((data ?? []) as Row[])[0] ?? null); });
    return () => { live = false; };
  }, [refresh]);
  const btn = (on: boolean) => `rounded-md px-3 py-1 text-sm ${on ? "bg-primary text-primary-foreground" : "border border-night-line"}`;
  const earlier = board !== PRIZE_LEVEL;
  const badge = (r: Row) => festive && !earlier && top && r.player === top.player && r.best === top.best
    ? <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground">{closed ? "🎄 Christmas Champion" : "🎁 Prize leader"}</span> : null;
  return (
    <section className="rounded-lg border border-night-line bg-night-panel p-4">
      <h2 className="text-lg font-semibold">Aim High, Vote Lowe leaderboard</h2>
      <p className="text-xs text-night-muted">One game, one board. Arcade scores — not checked like quiz scores, and not part of the Overall board.</p>
      <ChristmasPrizeNotice compact champion={closed ? top?.player ?? null : null} />
      <div className="mt-3 flex flex-wrap gap-2">
        {RANGES.map(([k, l]) => <button key={k} className={btn(range === k)} aria-pressed={range === k} onClick={() => setRange(k)}>{l}</button>)}
      </div>
      {earlier && <p className="mt-3 text-sm font-medium">Earlier {LEVELS[board].label} level — kept for the record, not part of the prize.</p>}
      {rows === null ? <p className="mt-3 text-sm text-night-muted">Loading…</p> : rows.length === 0 ? <p className="mt-3 text-sm text-night-muted">No scores yet — be the first.</p> : (
        <ol className="mt-3 divide-y divide-night-line text-sm">
          {rows.map((r, i) => <li key={i} className="flex justify-between py-1.5"><span>{i + 1}. {r.player}{badge(r)}</span><span className="font-mono">{r.best}</span></li>)}
        </ol>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-night-line pt-3 text-xs text-night-muted">
        <span>Earlier levels:</span>
        {EARLIER_LEVELS.map((d) => <button key={d} className={btn(board === d)} aria-pressed={board === d} onClick={() => setBoard(d)}>{LEVELS[d].label}</button>)}
        {earlier && <button className={btn(false)} onClick={() => setBoard(PRIZE_LEVEL)}>Back to the current board</button>}
      </div>
    </section>
  );
}
