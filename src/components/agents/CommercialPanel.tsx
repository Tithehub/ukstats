import { useQuery } from "@tanstack/react-query";
import { commercialQuery } from "@/lib/commercial.functions";
import { AUDIENCE } from "@/lib/audience.data";
import { gbp } from "@/lib/rent-pricing";
import { fmtDate } from "@/lib/uk-stats";

const n = (v: number) => v.toLocaleString("en-GB");

/** Admin view of the commercial position. Payment figures come only from confirmed live payment records; visit figures are the dated reading used on the advertise page. */
export function CommercialPanel() {
  const { data, isPending, isError } = useQuery(commercialQuery);
  if (isPending) return <section className="rounded-xl border border-border p-4 text-sm text-muted-foreground">Loading commercial figures…</section>;
  if (isError || !data) return null;
  const s = data.subscriptions;
  const rows: [string, string, string][] = [
    ["Active paid subscriptions", n(s.active), s.cancelling ? `${n(s.cancelling)} set to cancel` : "none set to cancel"],
    ["Monthly recurring income", gbp(s.monthlyPence), s.unknownPlans ? `${n(s.unknownPlans)} on plans with no listed price, counted as £0` : "yearly plans spread over 12 months"],
    ["Ended subscriptions", n(s.ended), "all time"],
    ["Report subscriptions", n(data.reports.subscriptions), `${n(data.reports.singlePurchases)} single reports bought`],
    ["Rented streams, active", n(data.rentedStreams), "paid, live"],
    ["Sponsorship enquiries", n(data.enquiries.sponsorship), `${n(data.enquiries.sponsorship30)} in the last 30 days`],
    ["Contact messages", n(data.enquiries.contact), `${n(data.enquiries.contact30)} in the last 30 days`],
    ["Registered accounts", n(data.accounts.total), `${n(data.accounts.last30)} in the last 30 days`],
    ["Visits", n(AUDIENCE.visits), `${fmtDate(AUDIENCE.from)} to ${fmtDate(AUDIENCE.to)}, dated reading`],
    ["Visits from search engines", n(AUDIENCE.search.visits), "same period"],
  ];
  return (
    <section aria-labelledby="commercial" className="rounded-xl border border-border p-4">
      <h2 id="commercial" className="text-lg font-semibold">Commercial position</h2>
      <p className="mt-1 text-sm text-muted-foreground">Confirmed live records only. Test payments are left out.</p>
      <table className="mt-3 w-full text-sm"><tbody>
        {rows.map(([k, v, note]) => (
          <tr key={k} className="border-t border-border/60"><th scope="row" className="py-2 pr-3 text-left font-normal">{k}</th><td className="py-2 pr-3 text-right font-semibold tabular-nums">{v}</td><td className="py-2 text-muted-foreground">{note}</td></tr>
        ))}
      </tbody></table>
      <p className="mt-3 text-sm text-muted-foreground">Shown on the site now: {Object.entries(data.listings).map(([k, v]) => `${n(v)} ${k}`).join(", ") || "nothing"}.</p>
      <p className="mt-2 text-sm text-muted-foreground">Menu use, product clicks, checkout starts and enquiries are recorded as events once this version is published; read them in the project's Analytics view. Sponsor impressions and QR visits are not measured yet.</p>
    </section>
  );
}
