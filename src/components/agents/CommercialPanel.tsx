import { useQuery } from "@tanstack/react-query";
import { commercialQuery } from "@/lib/commercial.functions";
import { AUDIENCE } from "@/lib/audience.data";
import { AUDIENCE_QUALITY, FUNNEL_READING } from "@/lib/audience-quality.data";

const FUNNEL_LABELS: Record<string, string> = {
  "page:/advertise": "Visits to Advertise",
  "page:/rent": "Visits to Rent UKStats",
  "page:/reports": "Visits to Reports",
  "page:/sponsors": "Visits to Sponsors",
  "page:/embed": "Visits to Widgets",
  nav_destination_selected: "Menu destinations chosen",
  product_selected: "Product clicks",
  checkout_started: "Checkouts started",
  enquiry_sent: "Enquiries sent",
  sponsor_click: "Sponsor link clicks",
};
import { gbp } from "@/lib/rent-pricing";
import { fmtDate } from "@/lib/uk-stats";

const n = (v: number) => v.toLocaleString("en-GB");

/** Admin view of the commercial position. Payment figures come only from confirmed live payment records; visit figures are the dated reading used on the advertise page. */
export function CommercialPanel() {
  const { data, isPending, isError } = useQuery(commercialQuery);
  if (isPending)
    return (
      <section className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
        Loading commercial figures…
      </section>
    );
  if (isError || !data)
    return (
      <section role="alert" className="rounded-xl border border-border p-4 text-sm">
        Commercial figures are unavailable. Revenue and subscription counts cannot be confirmed.
      </section>
    );
  const s = data.subscriptions;
  const rows: [string, string, string][] = [
    [
      "Active subscriptions",
      n(s.active),
      s.cancelling ? `${n(s.cancelling)} set to cancel` : "none set to cancel",
    ],
    [
      "Estimated monthly subscription value",
      gbp(s.monthlyPence),
      s.unknownPlans
        ? `${n(s.unknownPlans)} on plans with no listed price, counted as £0`
        : "yearly plans spread over 12 months",
    ],
    ["Trial subscriptions", n(s.trialing), gbp(s.trialMonthlyPence) + "/month catalogue value"],
    ["Overdue subscriptions", n(s.overdue), gbp(s.overdueMonthlyPence) + "/month catalogue value"],
    ["Other subscription statuses", n(s.ended), "all time"],
    [
      "Report subscriptions",
      n(data.reports.subscriptions),
      `${n(data.reports.singlePurchases)} single reports bought`,
    ],
    ["Rented streams, active", n(data.rentedStreams), "paid, live"],
    [
      "Sponsorship enquiries",
      n(data.enquiries.sponsorship),
      `${n(data.enquiries.sponsorship30)} in the last 30 days`,
    ],
    [
      "Contact messages",
      n(data.enquiries.contact),
      `${n(data.enquiries.contact30)} in the last 30 days`,
    ],
    [
      "Registered accounts",
      n(data.accounts.total),
      `${n(data.accounts.last30)} in the last 30 days`,
    ],
    [
      "Visits",
      n(AUDIENCE.visits),
      `${fmtDate(AUDIENCE.from)} to ${fmtDate(AUDIENCE.to)}, dated reading`,
    ],
    ["Visits from search engines", n(AUDIENCE.search.visits), "same period"],
  ];
  return (
    <section aria-labelledby="commercial" className="rounded-xl border border-border p-4">
      <h2 id="commercial" className="text-lg font-semibold">
        Commercial position
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Subscription estimates use live records and catalogue prices, not cash receipts. Audience
        and funnel figures are dated readings.
      </p>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {rows.map(([k, v, note]) => (
            <tr key={k} className="border-t border-border/60">
              <th scope="row" className="py-2 pr-3 text-left font-normal">
                {k}
              </th>
              <td className="py-2 pr-3 text-right font-semibold tabular-nums">{v}</td>
              <td className="py-2 text-muted-foreground">{note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-muted-foreground">
        Shown on the site now:{" "}
        {Object.entries(data.listings)
          .map(([k, v]) => `${n(v)} ${k}`)
          .join(", ") || "nothing"}
        .
      </p>
      <h3 className="mt-5 text-sm font-semibold">Recurring income milestones</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Targets compared with the subscription estimate above, not verified MRR or cash receipts.
      </p>
      <ul className="mt-2 space-y-2 text-sm">
        {[1000, 3000, 5000, 10000, 25000].map((target) => (
          <li key={target} className="flex flex-wrap justify-between gap-2">
            <span>{gbp(target * 100)}/month target</span>
            <span className="tabular-nums">
              {gbp(Math.max(0, target * 100 - s.monthlyPence))} remaining
            </span>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 text-sm font-semibold">Towards a sale, as measured</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {fmtDate(FUNNEL_READING.from)} to {fmtDate(FUNNEL_READING.readAt.slice(0, 10))}, dated
        reading of the visit records. Unlisted steps have no reported count. Product clicks,
        checkout starts and enquiries are only recorded from the version that introduced them.
      </p>
      <table className="mt-2 w-full text-sm">
        <tbody>
          {FUNNEL_READING.rows.map(([k, v]) => (
            <tr key={k} className="border-t border-border/60">
              <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                {FUNNEL_LABELS[k] ?? k}
              </th>
              <td className="py-1.5 text-right font-semibold tabular-nums">{n(v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-muted-foreground">
        Engaged visits in the audience period: {n(AUDIENCE_QUALITY.engaged)} of{" "}
        {n(AUDIENCE_QUALITY.visits)} recorded ({n(AUDIENCE_QUALITY.uk.engaged)} from the UK).
        Sponsor card displays and clicks are counted per sponsor from the version that introduced
        them and shown on each sponsor's dashboard.
      </p>
    </section>
  );
}
