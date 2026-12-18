import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Snowflake } from "lucide-react";
import { gameEditionQuery, setGameEdition } from "@/lib/game-edition.functions";
import { EDITION_LABELS, GAME_EDITIONS, type GameEdition } from "@/lib/game-edition";

/** Admin switch between the Christmas edition and the normal Aim High, Vote Lowe game. */
export function GameEditionPanel() {
  const qc = useQueryClient();
  const q = useQuery(gameEditionQuery);
  const save = useServerFn(setGameEdition);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const m = useMutation({
    mutationFn: (edition: GameEdition) => save({ data: { edition } }),
    onSuccess: (r) => {
      if (r.ok) {
        setMsg({
          ok: true,
          text: `Saved — players now get the ${EDITION_LABELS[r.edition].toLowerCase()}.`,
        });
        qc.invalidateQueries({ queryKey: gameEditionQuery.queryKey });
      } else setMsg({ ok: false, text: r.error });
    },
    onError: (e) => setMsg({ ok: false, text: e instanceof Error ? e.message : "Couldn't save" }),
  });
  const current = q.data?.edition;
  return (
    <section className="mt-8 rounded-xl border border-night-line bg-night-panel p-5">
      <h2 className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-night-muted">
        <Snowflake className="h-4 w-4" aria-hidden /> Aim High, Vote Lowe edition
      </h2>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Game edition">
        {GAME_EDITIONS.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={current === e}
            disabled={m.isPending || !current || current === e}
            onClick={() => {
              setMsg(null);
              m.mutate(e);
            }}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 font-medium ${current === e ? "bg-electric text-night" : "border border-night-line"}`}
          >
            {m.isPending && m.variables === e ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : null}{" "}
            {EDITION_LABELS[e]}
            {current === e ? " (on now)" : ""}
          </button>
        ))}
      </div>
      {msg ? (
        <p className={`mt-2 text-sm ${msg.ok ? "text-fresh" : "text-overdue"}`}>{msg.text}</p>
      ) : null}
      <p className="mt-2 text-xs text-night-muted">
        The Christmas edition adds snow, trees, snowmen, decorations and presents worth extra
        points. Players see the change within a minute — no publishing needed.
      </p>
    </section>
  );
}
