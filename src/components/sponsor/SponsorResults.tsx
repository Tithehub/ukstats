import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { IMPRESSION_MS, PLACEMENT_NAMES, summarise, type DayRow } from "@/lib/sponsor-meter";
import { fmtDate } from "@/lib/uk-stats";

const n = (v: number) => v.toLocaleString("en-GB");
const DAYS = 30;

/** A sponsor's own measured results. The database returns only rows for sponsorships owned by the signed-in account. */
export function SponsorResults({ userId }: { userId: string }) {
  const q = useQuery({
    queryKey: ["sponsor-results", userId],
    queryFn: async (): Promise<DayRow[]> => {
      const since = new Date(Date.now() - DAYS * 86_400_000).toISOString().slice(0, 10);
      const mine = await supabase.from("sponsors").select("id").eq("user_id", userId);
      if (mine.error) throw mine.error;
      const ids = (mine.data ?? []).map((r) => r.id);
      if (!ids.length) return [];
      const { data, error } = await supabase
        .from("sponsor_daily_stats")
        .select("day,placement,shown,clicks")
        .in("sponsor_id", ids)
        .gte("day", since)
        .order("day");
      if (error) throw error;
      return data ?? [];
    },
  });
  const s = summarise(q.data ?? []);
  return (
    <section
      aria-labelledby="results"
      className="mt-10 rounded-md border border-night-line bg-night-panel/60 p-5"
    >
      <h2 id="results" className="text-xl font-semibold">
        Your results
      </h2>
      <p className="mt-1 text-sm text-night-muted">
        Last {DAYS} days, counted on the UKStats website.
      </p>
      {q.isPending ? (
        <p role="status" className="mt-4 text-night-muted">
          Loading your results…
        </p>
      ) : q.isError ? (
        <div role="alert" className="mt-4">
          <p>Your results could not be loaded just now.</p>
          <button
            type="button"
            onClick={() => void q.refetch()}
            className="mt-2 min-h-11 rounded-md border border-night-line px-4 text-sm font-medium"
          >
            Try again
          </button>
        </div>
      ) : s.daysWithResults === 0 ? (
        <p className="mt-4 text-night-muted">
          No displays or clicks have been counted yet. Counting began when this feature was
          published; results appear here from the first day your card is seen.
        </p>
      ) : (
        <>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {(
              [
                ["Card displays", n(s.shown)],
                ["Clicks to your site", n(s.clicks)],
                ["Click rate", s.rate === null ? "—" : `${(s.rate * 100).toFixed(1)}%`],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-md border border-night-line p-4">
                <dt className="text-sm text-night-muted">{k}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-night-muted">
            Results on {n(s.daysWithResults)} {s.daysWithResults === 1 ? "day" : "days"},{" "}
            {s.first ? fmtDate(s.first) : ""} to {s.last ? fmtDate(s.last) : ""}.
          </p>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-night-muted">
                <th scope="col" className="py-1.5 font-normal">
                  Where
                </th>
                <th scope="col" className="py-1.5 text-right font-normal">
                  Displays
                </th>
                <th scope="col" className="py-1.5 text-right font-normal">
                  Clicks
                </th>
              </tr>
            </thead>
            <tbody>
              {s.placements.map((p) => (
                <tr key={p.placement} className="border-t border-night-line/60">
                  <th scope="row" className="py-1.5 text-left font-normal">
                    {PLACEMENT_NAMES[p.placement] ?? p.placement}
                  </th>
                  <td className="py-1.5 text-right tabular-nums">{n(p.shown)}</td>
                  <td className="py-1.5 text-right tabular-nums">{n(p.clicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <h3 className="mt-5 text-sm font-semibold">How this is counted</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-night-muted">
        <li>
          A display is counted when your card has been fully on screen for {IMPRESSION_MS / 1000}{" "}
          seconds in a browser tab that is in front. A card in a hidden tab is not counted.
        </li>
        <li>
          Browsers that identify themselves as automated are left out. Automated browsers that do
          not identify themselves cannot be told apart, so displays are a measured count, not a
          count of people.
        </li>
        <li>
          Not counted here: YouTube viewers, TV and venue screens, rented broadcasts, and people who
          scan your QR code (those visits arrive on your own website, marked{" "}
          <span className="font-mono">ref=ukstats_stream</span>).
        </li>
        <li>
          These are measured results, not a forecast. UKStats does not guarantee displays, clicks or
          sales.
        </li>
      </ul>
    </section>
  );
}
