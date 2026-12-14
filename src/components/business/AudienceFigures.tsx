import { AUDIENCE } from "@/lib/audience.data";
import { AUDIENCE_QUALITY as Q, BROADCAST_VIEWING as B } from "@/lib/audience-quality.data";
import { fmtDate } from "@/lib/uk-stats";
import { useQuery } from "@tanstack/react-query";
import { commercialSettingsQuery } from "@/lib/commercial-settings.functions";

const n = (v: number) => v.toLocaleString("en-GB");
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");
const CHANNEL: Record<string, string> = {
  search: "Search engines",
  social: "Social media",
  referral: "Links on other sites",
  direct: "No referrer recorded",
};
const names = new Intl.DisplayNames(["en-GB"], { type: "region" });
const country = (code: string) => {
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
};

function Tiles({ rows }: { rows: [label: string, value: string, note?: string][] }) {
  return (
    <dl className="mt-3 grid gap-3 sm:grid-cols-3">
      {rows.map(([k, v, note]) => (
        <div key={k} className="rounded-xl border border-border bg-card p-4">
          <dt className="text-sm text-muted-foreground">{k}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd>
          {note ? <dd className="mt-1 text-xs text-muted-foreground">{note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
function Rows({
  title,
  head,
  rows,
}: {
  title: string;
  head?: [string, string];
  rows: readonly (readonly [string, ...number[]])[];
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h4 className="text-sm font-semibold">{title}</h4>
      <table className="mt-2 w-full text-sm">
        {head ? (
          <thead>
            <tr>
              <td />
              <th scope="col" className="pb-1 text-right text-xs font-normal text-muted-foreground">
                {head[0]}
              </th>
              <th scope="col" className="pb-1 text-right text-xs font-normal text-muted-foreground">
                {head[1]}
              </th>
            </tr>
          </thead>
        ) : null}
        <tbody>
          {rows.map(([k, ...v]) => (
            <tr key={k} className="border-t border-border/60">
              <th scope="row" className="py-1.5 text-left font-normal">
                {k}
              </th>
              {v.map((x, i) => (
                <td key={i} className="py-1.5 text-right tabular-nums">
                  {n(x)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** YouTube figures an administrator typed in from YouTube Studio, with their period. Kept apart from website figures: the same person may be counted in both. */
function YoutubeBlock() {
  const { data } = useQuery(commercialSettingsQuery);
  const y = data?.youtube;
  const rows: [string, string][] = y
    ? (
        [
          ["Views", y.views],
          ["Watch hours", y.watchHours],
          ["Average view (seconds)", y.averageViewSeconds],
          ["Peak watching at once", y.peakConcurrent],
          ["Subscribers", y.subscribers],
        ] as const
      ).flatMap(([k, v]) => (v === null ? [] : [[k, n(v)] as [string, string]]))
    : [];
  return (
    <>
      <h3 className="mt-6 text-base font-semibold">YouTube live stream</h3>
      {y ? (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            {fmtDate(y.from)} to {fmtDate(y.to)} · Entered by UKStats from YouTube Studio on{" "}
            {fmtDate(y.enteredAt.slice(0, 10))} · Not added to website figures: a viewer may be
            counted in both.
          </p>
          <Tiles rows={rows.map(([k, v]) => [k, v])} />
        </>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          YouTube figures have not been entered yet, so none are quoted. When they are, they appear
          here with their dates, separate from website figures.
        </p>
      )}
    </>
  );
}

/** Measured audience figures in the groups an advertiser asks about, each with its period, its definition and what it cannot show. Every number comes from the dated readings; nothing is estimated. */
export function AudienceFigures() {
  const a = AUDIENCE;
  const hoursLive = Math.max(
    1,
    Math.round((Date.parse(B.readAt) - Date.parse(B.since)) / 3_600_000),
  );
  return (
    <section aria-labelledby="audience" className="mt-12">
      <h2 id="audience" className="text-xl font-semibold">
        Audience, as measured
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {fmtDate(Q.from)} to {fmtDate(Q.to)} · Source: {a.source} · Read on {fmtDate(Q.readOn)}
      </p>

      <h3 className="mt-6 text-base font-semibold">UK audience</h3>
      <Tiles
        rows={[
          ["Visits from the UK", n(Q.uk.visits), `${n(Q.uk.pageViews)} page views`],
          [
            "Engaged UK visits",
            n(Q.uk.engaged),
            `${pct(Q.uk.engaged, Q.uk.visits)} of UK visits · ${pct(Q.uk.engaged, Q.engaged)} of all engaged visits`,
          ],
          [
            "UK visits from search engines",
            n(Q.uk.fromSearch),
            `${n(Q.uk.foregroundHours)} hours with the page on screen`,
          ],
        ]}
      />

      <h3 className="mt-6 text-base font-semibold">Engaged visits</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        An engaged visit kept a page on screen for 30 seconds or more, clicked something, or opened
        more than one page. It is a count of activity, not proof of a person.
      </p>
      <Tiles
        rows={[
          ["Engaged visits", n(Q.engaged), `${pct(Q.engaged, Q.visits)} of all recorded visits`],
          [
            "Typical engaged visit",
            `${n(Q.engagedMedianSeconds)} seconds`,
            "median time with the page on screen",
          ],
          [
            "Time on screen, all visits",
            `${n(Q.foregroundHours)} hours`,
            "only while the tab was in front",
          ],
        ]}
      />
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Rows
          title="Engaged visits by country"
          rows={Q.engagedCountries.map(([c, v]) => [country(c), v] as const)}
        />
        <Rows
          title="How visits arrived"
          head={["Visits", "Engaged"]}
          rows={Q.channels.map(([c, v, e]) => [CHANNEL[c] ?? c, v, e] as const)}
        />
      </div>

      <h3 className="mt-6 text-base font-semibold">All recorded traffic</h3>
      <Tiles
        rows={[
          ["Visits recorded", n(Q.visits), `${n(Q.pageViews)} page views`],
          [
            "Visits with no recorded activity",
            n(Q.noActivity),
            "one page, no click, no time on screen",
          ],
          [
            "Declared automated visits",
            n(Q.knownAutomated),
            "browsers that identify themselves as bots",
          ],
        ]}
      />
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Rows title="All recorded visits by country" rows={a.countries} />
        <Rows title="All recorded visits by device" rows={a.devices} />
      </div>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {a.caveats.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>

      <h3 className="mt-6 text-base font-semibold">Live broadcast on the website</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Counted since {fmtDate(B.since.slice(0, 10))}, when the broadcast became the home page; this
        reading covers its first {n(hoursLive)} {hoursLive === 1 ? "hour" : "hours"} and includes
        our own checks. Time counts only while the broadcast tab was in front.
      </p>
      <Tiles
        rows={[
          ["Broadcast viewings", n(B.watched), `${n(B.opened)} opened`],
          [
            "Watch time",
            `${n(B.watchHours)} hours`,
            `average ${n(B.averageSeconds)} s · median ${n(B.medianSeconds)} s`,
          ],
          ["Most watching together", n(B.peakTogether), "visits active in the same five minutes"],
        ]}
      />

      <YoutubeBlock />

      <h3 className="mt-6 text-sm font-semibold">Not measured</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {a.notMeasured.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </section>
  );
}
