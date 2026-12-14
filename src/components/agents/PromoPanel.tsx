import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  commercialSettingsQuery,
  setPromoChoice,
  setYoutubeFigures,
} from "@/lib/commercial-settings.functions";
import { promoCards, PROMO_SPECS } from "@/lib/live/broadcast-promos";
import { fmtDate } from "@/lib/uk-stats";

const box = "min-h-11 w-full rounded-lg border border-night-line bg-night px-3 text-sm";
const FIELDS = [
  ["views", "Views"],
  ["watchHours", "Watch hours"],
  ["averageViewSeconds", "Average view (seconds)"],
  ["peakConcurrent", "Peak watching at once"],
  ["subscribers", "Subscribers"],
] as const;

/** Admin: preview and switch on UKStats' own promotion cards for the LIVE section broadcasts, and enter dated YouTube Studio figures by hand. */
export function PromoPanel() {
  const qc = useQueryClient();
  const q = useQuery(commercialSettingsQuery);
  const savePromos = useServerFn(setPromoChoice),
    saveYt = useServerFn(setYoutubeFigures);
  const [ids, setIds] = useState<string[] | null>(null);
  const [yt, setYt] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (q.data && ids === null) setIds(q.data.promos);
  }, [q.data, ids]);
  const done = (text: string) => {
    setMsg(text);
    void qc.invalidateQueries({ queryKey: commercialSettingsQuery.queryKey });
  };
  const promos = useMutation({
    mutationFn: (v: string[]) => savePromos({ data: { ids: v } }),
    onSuccess: (r) =>
      done(
        r.ok
          ? "Promotion cards saved. Broadcasts pick the change up within 15 minutes."
          : "Couldn't save — please try again.",
      ),
    onError: () => setMsg("Couldn't save — please try again."),
  });
  const youtube = useMutation({
    mutationFn: () =>
      saveYt({
        data: {
          from: yt["from"],
          to: yt["to"],
          ...Object.fromEntries(FIELDS.map(([k]) => [k, yt[k]?.trim() ? Number(yt[k]) : null])),
        },
      }),
    onSuccess: (r) =>
      done(r.ok ? "YouTube figures saved and shown on the advertise page." : r.error),
    onError: () => setMsg("Couldn't save — please try again."),
  });
  const cards = promoCards(
    "preview",
    PROMO_SPECS.map((p) => p.id),
  );
  const on = ids ?? [];
  return (
    <section
      aria-labelledby="promo-panel"
      className="mt-8 rounded-xl border border-night-line bg-night-panel p-5"
    >
      <h2
        id="promo-panel"
        className="font-mono text-[12px] uppercase tracking-[0.14em] text-night-muted"
      >
        UKStats promotion cards on LIVE sections
      </h2>
      <p className="mt-2 text-sm text-night-muted">
        These fill sponsor-card places that are not sold. They never take a paying sponsor's place,
        and “Sponsor this broadcast” always stays on. Each link carries its own campaign code per
        LIVE channel.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {cards.map((c) => {
          const locked = c.id === "promo-sponsor";
          return (
            <li key={c.id} className="rounded-lg border border-night-line p-3">
              <label className="flex min-h-11 items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 size-5"
                  checked={locked || on.includes(c.id)}
                  disabled={locked || ids === null}
                  onChange={(e) =>
                    setIds(e.target.checked ? [...on, c.id] : on.filter((x) => x !== c.id))
                  }
                />
                <span className="min-w-0">
                  <span className="block font-mono text-[11px] uppercase tracking-wider text-night-muted">
                    {c.tag}
                  </span>
                  <span className="block font-semibold uppercase">{c.name}</span>
                  <span className="block break-all font-mono text-[12px] text-electric-soft">
                    {c.label}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        disabled={ids === null || promos.isPending}
        onClick={() => promos.mutate(on)}
        className="mt-3 min-h-11 rounded-lg bg-electric px-4 font-medium text-night disabled:opacity-60"
      >
        Save promotion cards
      </button>

      <h3 className="mt-8 font-mono text-[12px] uppercase tracking-[0.14em] text-night-muted">
        YouTube figures (typed in from YouTube Studio)
      </h3>
      <p className="mt-2 text-sm text-night-muted">
        YouTube's private figures cannot be read automatically here, so enter them with the period
        they cover. They are shown separately from website figures and never added to them. Leave a
        box empty if you don't have that figure.
      </p>
      {q.data?.youtube ? (
        <p className="mt-2 text-sm">
          Currently shown: {fmtDate(q.data.youtube.from)} to {fmtDate(q.data.youtube.to)}, entered{" "}
          {fmtDate(q.data.youtube.enteredAt.slice(0, 10))}.
        </p>
      ) : (
        <p className="mt-2 text-sm">
          Nothing entered yet, so the advertise page says YouTube figures are not available.
        </p>
      )}
      <form
        className="mt-3 grid gap-3 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          setMsg(null);
          youtube.mutate();
        }}
      >
        {(
          [
            ["from", "Period start"],
            ["to", "Period end"],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="text-sm">
            {l}
            <input
              type="date"
              required
              value={yt[k] ?? ""}
              onChange={(e) => setYt({ ...yt, [k]: e.target.value })}
              className={`mt-1 ${box}`}
            />
          </label>
        ))}
        {FIELDS.map(([k, l]) => (
          <label key={k} className="text-sm">
            {l}
            <input
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              value={yt[k] ?? ""}
              onChange={(e) => setYt({ ...yt, [k]: e.target.value })}
              className={`mt-1 ${box}`}
            />
          </label>
        ))}
        <div className="flex items-end">
          <button
            type="submit"
            disabled={youtube.isPending}
            className="min-h-11 rounded-lg bg-electric px-4 font-medium text-night disabled:opacity-60"
          >
            Save YouTube figures
          </button>
        </div>
      </form>
      {msg ? (
        <p role="status" className="mt-3 text-sm">
          {msg}
        </p>
      ) : null}
    </section>
  );
}
