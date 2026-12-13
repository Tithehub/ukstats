import { AUDIENCE } from "@/lib/audience.data";
import { fmtDate } from "@/lib/uk-stats";

const n = (v: number) => v.toLocaleString("en-GB");

/** Measured audience figures with their period and source, and a plain list of what is not measured yet. */
export function AudienceFigures() {
  const a = AUDIENCE;
  return (
    <section aria-labelledby="audience" className="mt-12">
      <h2 id="audience" className="text-xl font-semibold">Audience, as measured</h2>
      <p className="mt-2 text-sm text-muted-foreground">{fmtDate(a.from)} to {fmtDate(a.to)} · Source: {a.source} · Read on {fmtDate(a.readOn)}</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        {[["Visits", n(a.visits)], ["Page views", n(a.pageViews)], ["Visits from search engines", `${n(a.search.visits)} · about ${a.search.avgSeconds} seconds each`]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border bg-card p-4"><dt className="text-sm text-muted-foreground">{k}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {([["Visits by country", a.countries], ["Visits by device", a.devices]] as const).map(([title, rows]) => (
          <div key={title} className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-sm font-semibold">{title}</h3>
            <table className="mt-2 w-full text-sm"><tbody>
              {rows.map(([k, v]) => <tr key={k} className="border-t border-border/60"><th scope="row" className="py-1.5 text-left font-normal">{k}</th><td className="py-1.5 text-right tabular-nums">{n(v)}</td></tr>)}
            </tbody></table>
          </div>
        ))}
      </div>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{a.caveats.map((c) => <li key={c}>{c}</li>)}</ul>
      <h3 className="mt-5 text-sm font-semibold">Not measured yet</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{a.notMeasured.map((c) => <li key={c}>{c}</li>)}</ul>
    </section>
  );
}
