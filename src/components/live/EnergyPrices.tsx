import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { LoaderCircle, MonitorPlay, Radio, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareRow } from "@/components/ShareRow";
import { energyCost } from "@/lib/live/energy/energy-cost";
import { europePricesQuery } from "@/lib/live/energy/energy.functions";
import { EUROPE_DEFS, europePage, periodLabel } from "@/lib/live/energy/europe-prices";
import {
  PRICES_COPIED_AT,
  PRICE_BANDS,
  PRICE_RANGES,
  PRICE_SERIES,
  editionStatus,
  extremes,
  fmtValue,
  latestPoint,
  priceSeries,
  rangeAvailable,
  sliceRange,
  type Fuel,
  type PriceRange,
  type PriceSeries,
} from "@/lib/live/energy/prices";
import { fmtMeasured, londonDay } from "@/lib/live/source";
import { fmtDate } from "@/lib/uk-stats";
import { SeriesChart, type ChartSeries } from "./SeriesChart";

export type PriceView =
  "household" | "business" | "compare" | "consumption" | "europe" | "calculator";
export const PRICE_VIEWS: readonly { id: PriceView; label: string }[] = [
  { id: "household", label: "Household" },
  { id: "business", label: "Business" },
  { id: "compare", label: "Compare" },
  { id: "consumption", label: "Consumption" },
  { id: "europe", label: "Europe" },
  { id: "calculator", label: "Cost calculator" },
];

const PILL =
  "min-h-11 rounded-md border px-3 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric";
const ON = "border-electric bg-electric/20 text-night-fg",
  OFF = "border-night-line text-night-muted hover:text-night-fg";
const PANEL = "rounded-xl border border-night-line bg-night-panel p-4 sm:p-5";
const COLOURS = [
  { stroke: "stroke-fuel-wind", dot: "bg-fuel-wind" },
  { stroke: "stroke-fuel-gas", dot: "bg-fuel-gas" },
  { stroke: "stroke-fuel-nuclear", dot: "bg-fuel-nuclear" },
] as const;
const get = (id: string): PriceSeries => {
  const s = priceSeries(id);
  if (!s) throw new Error(`Unknown series ${id}`);
  return s;
};

function Pills<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string; disabled?: boolean; why?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          disabled={o.disabled}
          title={o.disabled ? o.why : undefined}
          onClick={() => onChange(o.id)}
          className={`${PILL} ${value === o.id ? ON : OFF} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-night-muted`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Where a yearly figure comes from: table, coverage, publication date, next release. Never called live. */
export function SourceLine({ s, today }: { s: PriceSeries; today: string | null }) {
  const due = today ? editionStatus(s, today) === "newer-due" : false;
  return (
    <p className="font-mono text-[11px] leading-relaxed text-night-muted">
      <span
        className={`mr-2 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${due ? "border-ageing/60 bg-ageing/15 text-ageing" : "border-night-line text-night-muted"}`}
      >
        {due ? "Yearly statistic · newer edition due" : "Yearly statistic"}
      </span>
      <a
        className="underline decoration-night-line underline-offset-2 hover:text-electric-soft"
        href={s.url}
        target="_blank"
        rel="noreferrer"
      >
        {s.publisher} · {s.table}
      </a>
      {" · "}
      {s.coverage} · published {fmtDate(s.published)}
      {s.nextUpdate
        ? ` · next update ${fmtDate(s.nextUpdate)}`
        : " · next update not announced in the table"}
    </p>
  );
}

/** One published yearly figure. Reusable as a broadcast tile later: it takes a series and nothing else. */
export function PriceCard({ s, today }: { s: PriceSeries; today: string | null }) {
  const last = latestPoint(s),
    ex = extremes(s);
  return (
    <article className="flex min-w-0 flex-col gap-2 rounded-xl border border-night-line bg-night-panel p-4">
      <h3 className="text-[13px] font-medium leading-snug text-night-muted">{s.label}</h3>
      <p className="font-mono text-3xl font-semibold tracking-tight">
        {last ? fmtValue(last[1], s.unit) : "—"}
        <span className="ml-1.5 text-base font-medium text-night-muted">{s.unit}</span>
      </p>
      <p className="text-[12px] leading-snug text-night-muted">
        {last ? `Year ${last[0]}. ` : "Not published. "}
        {s.basis}
      </p>
      {ex ? (
        <p className="text-[12px] leading-snug text-night-muted">
          Highest in this table: {fmtValue(ex.peak[1], s.unit)} ({ex.peak[0]}). Lowest:{" "}
          {fmtValue(ex.low[1], s.unit)} ({ex.low[0]}). Covers {s.points[0]![0]} to {last![0]}.
        </p>
      ) : null}
      <div className="mt-auto">
        <SourceLine s={s} today={today} />
      </div>
    </article>
  );
}

function Chart({
  title,
  note,
  ids,
  labels,
  range,
  today,
}: {
  title: string;
  note?: ReactNode;
  ids: string[];
  labels?: string[];
  range: PriceRange;
  today: string | null;
}) {
  const list = ids.map(get);
  const usable = rangeAvailable(range, list) ? range : "all";
  const series: ChartSeries[] = list.map((s, i) => ({
    label: labels?.[i] ?? s.label,
    points: sliceRange(s, usable),
    ...COLOURS[i % COLOURS.length]!,
  }));
  const years = [...new Set(series.flatMap((s) => s.points.map((p) => p[0])))].sort(
    (a, b) => b - a,
  );
  const id = useId();
  return (
    <section aria-labelledby={id} className={PANEL}>
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      {note ? (
        <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-night-muted">{note}</p>
      ) : null}
      {usable !== range ? (
        <p className="mt-1 text-[12px] text-ageing">
          These tables do not go back that far, so all published years are shown.
        </p>
      ) : null}
      <div className="mt-3">
        <SeriesChart series={series} unit={list[0]!.unit} label={title} />
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-[13px] font-medium text-electric-soft">
          Show the figures as a table
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-[13px]">
            <caption className="sr-only">
              {title}, {list[0]!.unit}
            </caption>
            <thead>
              <tr className="border-b border-night-line text-night-muted">
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  Year
                </th>
                {series.map((s) => (
                  <th key={s.label} scope="col" className="py-1.5 pr-3 text-right font-medium">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y} className="border-b border-night-line/50">
                  <th scope="row" className="py-1.5 pr-3 font-mono font-normal">
                    {y}
                  </th>
                  {series.map((s) => {
                    const p = s.points.find((q) => q[0] === y);
                    return (
                      <td key={s.label} className="py-1.5 pr-3 text-right font-mono tabular-nums">
                        {p ? (
                          fmtValue(p[1], list[0]!.unit)
                        ) : (
                          <span className="text-night-muted">Not published</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <div className="mt-3 space-y-1">
        {[...new Map(list.map((s) => [s.table, s])).values()].map((s) => (
          <SourceLine key={s.table} s={s} today={today} />
        ))}
      </div>
    </section>
  );
}

function Europe() {
  const q = useQuery(europePricesQuery());
  const [pick, setPick] = useState<(typeof EUROPE_DEFS)[number]["id"]>("hh-elec");
  const i = EUROPE_DEFS.findIndex((d) => d.id === pick),
    def = EUROPE_DEFS[i]!;
  const t = q.data?.tables[i] ?? null;
  let rank = 0;
  return (
    <section aria-labelledby="eu-h" className={PANEL}>
      <h2 id="eu-h" className="text-xl font-semibold">
        Energy prices across Europe
      </h2>
      <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-night-muted">
        Eurostat's half-yearly prices, in euro per kWh exactly as published, cheapest first. The
        United Kingdom no longer reports to Eurostat, so it is not in this table; UK figures on the
        other tabs use a different method and must not be read against these.
      </p>
      <div className="mt-3">
        <Pills
          label="Price table"
          options={EUROPE_DEFS.map((d) => ({ id: d.id, label: d.label }))}
          value={pick}
          onChange={setPick}
        />
      </div>
      <p className="mt-3 text-[13px] text-night-muted">{def.basis}</p>
      {q.isPending ? (
        <p role="status" className="mt-4 flex items-center gap-2 text-[14px] text-night-muted">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Loading Eurostat's figures…
        </p>
      ) : !t ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-night-line bg-night p-4 text-[14px] text-night-muted"
        >
          Eurostat did not answer and no saved copy exists yet, so no figures are shown.{" "}
          <button
            type="button"
            className="underline hover:text-electric-soft"
            onClick={() => void q.refetch()}
          >
            Try again
          </button>{" "}
          or open{" "}
          <a
            className="underline hover:text-electric-soft"
            href={europePage(def)}
            target="_blank"
            rel="noreferrer"
          >
            Eurostat's table
          </a>
          .
        </div>
      ) : (
        <>
          <p className="mt-3 font-mono text-[12px] text-night-muted">
            Period: {periodLabel(t.period)} · half-yearly statistic
            {q.data?.failed[i]
              ? " · Eurostat did not answer just now, showing the last saved copy"
              : ""}
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-[14px]">
              <caption className="sr-only">
                {def.label}, euro per kWh, {periodLabel(t.period)}
              </caption>
              <thead>
                <tr className="border-b border-night-line text-[13px] text-night-muted">
                  <th scope="col" className="w-12 py-1.5 pr-3 font-medium">
                    Rank
                  </th>
                  <th scope="col" className="py-1.5 pr-3 font-medium">
                    Country
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    Euro per kWh
                  </th>
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r) => (
                  <tr key={r.geo} className="border-b border-night-line/50">
                    <td className="py-1.5 pr-3 font-mono text-night-muted">
                      {r.value !== null ? ++rank : "—"}
                    </td>
                    <th scope="row" className="py-1.5 pr-3 font-normal">
                      {r.name}
                      {r.flag === "e" ? (
                        <span className="ml-2 font-mono text-[11px] uppercase text-electric-soft">
                          estimated
                        </span>
                      ) : r.flag === "p" ? (
                        <span className="ml-2 font-mono text-[11px] uppercase text-electric-soft">
                          provisional
                        </span>
                      ) : null}
                    </th>
                    <td className="py-1.5 text-right font-mono tabular-nums">
                      {r.value !== null ? (
                        `€${r.value.toFixed(4)}`
                      ) : (
                        <span className="text-night-muted">Not published</span>
                      )}
                    </td>
                  </tr>
                ))}
                {t.eu ? (
                  <tr className="border-t-2 border-night-line">
                    <td className="py-1.5 pr-3 font-mono text-night-muted">—</td>
                    <th scope="row" className="py-1.5 pr-3 font-normal">
                      {t.eu.name}
                    </th>
                    <td className="py-1.5 text-right font-mono tabular-nums">
                      €{t.eu.value!.toFixed(4)}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <p className="mt-3 font-mono text-[11px] leading-relaxed text-night-muted">
            <a
              className="underline decoration-night-line underline-offset-2 hover:text-electric-soft"
              href={europePage(def)}
              target="_blank"
              rel="noreferrer"
            >
              Eurostat · {def.dataset}
            </a>
            {t.updated ? ` · table last updated by Eurostat ${fmtDate(t.updated)}` : ""}
            {q.data?.fetchedAt[i] ? ` · read ${fmtMeasured(q.data.fetchedAt[i])}` : ""} · © European
            Union, reuse permitted with attribution
          </p>
        </>
      )}
    </section>
  );
}

const FIELD =
  "mt-1 min-h-11 w-full rounded-md border border-night-line bg-night px-3 font-mono text-[15px] text-night-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric";
const gbp = (v: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(v);

function Calculator() {
  const hh = {
    eu: latestPoint(get("hh-elec-unit")),
    ef: latestPoint(get("hh-elec-fixed")),
    gu: latestPoint(get("hh-gas-unit")),
    gf: latestPoint(get("hh-gas-fixed")),
    eb: latestPoint(get("hh-elec-bill")),
    gb: latestPoint(get("hh-gas-bill")),
  };
  const biz = { eu: latestPoint(get("biz-elec-average")), gu: latestPoint(get("biz-gas-average")) };
  const start = (kind: "household" | "business") =>
    kind === "household"
      ? {
          elecKwh: "3400",
          gasKwh: "11200",
          elecRate: hh.eu ? hh.eu[1].toFixed(2) : "",
          gasRate: hh.gu ? hh.gu[1].toFixed(2) : "",
          elecStanding: hh.ef ? ((hh.ef[1] / 365) * 100).toFixed(2) : "",
          gasStanding: hh.gf ? ((hh.gf[1] / 365) * 100).toFixed(2) : "",
          days: "365",
        }
      : {
          elecKwh: "",
          gasKwh: "",
          elecRate: biz.eu ? biz.eu[1].toFixed(2) : "",
          gasRate: biz.gu ? biz.gu[1].toFixed(2) : "",
          elecStanding: "0",
          gasStanding: "0",
          days: "365",
        };
  const [kind, setKind] = useState<"household" | "business">("household");
  const [f, setF] = useState(() => start("household"));
  const n = (v: string) => (v.trim() === "" ? 0 : Number(v));
  const r = energyCost({
    elecKwh: n(f.elecKwh),
    gasKwh: n(f.gasKwh),
    elecRate: n(f.elecRate),
    gasRate: n(f.gasRate),
    elecStanding: n(f.elecStanding),
    gasStanding: n(f.gasStanding),
    days: Number(f.days),
  });
  const field = (key: keyof typeof f, label: string, hint: string) => (
    <label className="block text-[13px] font-medium">
      {label}
      <input
        inputMode="decimal"
        value={f[key]}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
        className={FIELD}
        aria-describedby={`h-${key}`}
      />
      <span id={`h-${key}`} className="mt-1 block text-[12px] font-normal text-night-muted">
        {hint}
      </span>
    </label>
  );
  return (
    <section aria-labelledby="calc-h" className={PANEL}>
      <h2 id="calc-h" className="text-xl font-semibold">
        Energy cost calculator
      </h2>
      <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-night-muted">
        Type the usage and rates from your own bill. The result is an estimate from your numbers,
        not a quote and not a promise of savings.
      </p>
      <div className="mt-3">
        <Pills
          label="Customer type"
          options={
            [
              { id: "household", label: "Household" },
              { id: "business", label: "Business" },
            ] as const
          }
          value={kind}
          onChange={(k) => {
            setKind(k);
            setF(start(k));
          }}
        />
      </div>
      <p className="mt-2 text-[12px] leading-relaxed text-night-muted">
        {kind === "household"
          ? `Starting values: DESNZ's ${hh.eu?.[0] ?? ""} UK average unit prices, its average yearly fixed cost spread over 365 days, and the yearly usage DESNZ assumes for a typical bill (3,400 kWh electricity, 11,200 kWh gas).`
          : `Starting rates: DESNZ's ${biz.eu?.[0] ?? ""} average price for all business sizes (includes Climate Change Levy, excludes VAT). DESNZ publishes no business standing charge, so it starts at zero. Businesses are not covered by the household price cap.`}
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {field("elecKwh", "Electricity used (kWh)", "In the billing period")}
        {field("elecRate", "Electricity unit rate (p/kWh)", "Pence per kWh")}
        {field("elecStanding", "Electricity standing charge", "Pence per day")}
        {field("days", "Billing period (days)", "365 for a year, 30 for a month")}
        {field("gasKwh", "Gas used (kWh)", "In the billing period")}
        {field("gasRate", "Gas unit rate (p/kWh)", "Pence per kWh")}
        {field("gasStanding", "Gas standing charge", "Pence per day")}
      </div>
      <div aria-live="polite" className="mt-5 rounded-lg border border-night-line bg-night p-4">
        {r ? (
          <>
            <p className="font-mono text-[11px] uppercase tracking-wider text-electric-soft">
              Estimate from the numbers above
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
              {(
                [
                  ["This period", r.total],
                  ["Electricity", r.elec],
                  ["Gas", r.gas],
                  ["Per day", r.perDay],
                  ["Per month", r.perMonth],
                  ["Per year", r.perYear],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[12px] text-night-muted">{k}</dt>
                  <dd className="font-mono text-xl font-semibold tabular-nums">{gbp(v)}</dd>
                </div>
              ))}
            </dl>
            {kind === "household" && hh.eb && hh.gb ? (
              <p className="mt-3 text-[12px] leading-relaxed text-night-muted">
                For comparison, DESNZ's typical-bill estimates for {hh.eb[0]}: electricity £
                {fmtValue(hh.eb[1], "£")} and gas £{fmtValue(hh.gb[1], "£")} a year at its assumed
                usage. Those are estimates for a typical household, not the average of real bills.
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-[14px] text-night-muted">
            Enter numbers of zero or more, and a billing period of at least one day, to see an
            estimate.
          </p>
        )}
      </div>
    </section>
  );
}

function BandTable({ fuel, today }: { fuel: Fuel; today: string | null }) {
  const rows = PRICE_SERIES.filter((s) => s.group === "business" && s.fuel === fuel);
  const first = rows[0];
  if (!first) return null;
  return (
    <section aria-labelledby="band-h" className={PANEL}>
      <h2 id="band-h" className="text-xl font-semibold">
        Business {fuel} prices by size of user
      </h2>
      <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-night-muted">{first.basis}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[460px] text-left text-[14px]">
          <thead>
            <tr className="border-b border-night-line text-[13px] text-night-muted">
              <th scope="col" className="py-1.5 pr-3 font-medium">
                Size band
              </th>
              <th scope="col" className="py-1.5 pr-3 font-medium">
                Yearly use (MWh)
              </th>
              <th scope="col" className="py-1.5 text-right font-medium">
                Pence per kWh
              </th>
              <th scope="col" className="py-1.5 pl-3 text-right font-medium">
                Year
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const p = latestPoint(s);
              const b = PRICE_BANDS[fuel].find((x) => x[0] === s.band);
              return (
                <tr key={s.id} className="border-b border-night-line/50">
                  <th scope="row" className="py-1.5 pr-3 font-normal">
                    {s.band === "Average" ? "All sizes (average)" : s.band}
                  </th>
                  <td className="py-1.5 pr-3 font-mono text-night-muted">{b ? b[1] : "—"}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums">
                    {p ? fmtValue(p[1], s.unit) : "Not published"}
                  </td>
                  <td className="py-1.5 pl-3 text-right font-mono text-night-muted">
                    {p ? p[0] : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3">
        <SourceLine s={first} today={today} />
      </div>
    </section>
  );
}

/** UK energy price and consumption history. Yearly official statistics: nothing on this page is a live reading. */
export function EnergyPrices({
  view,
  fuel,
  range,
  onChange,
}: {
  view: PriceView;
  fuel: Fuel;
  range: PriceRange;
  onChange: (next: { view?: PriceView; fuel?: Fuel; range?: PriceRange }) => void;
}) {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(londonDay(Date.now())), []);
  const e = fuel === "electricity" ? "elec" : "gas";
  const shown = useMemo(
    () =>
      view === "household"
        ? [get(`hh-${e}-unit`), get(`hh-${e}-bill`)]
        : view === "business"
          ? [get(`biz-${e}-average`)]
          : view === "compare"
            ? [get("hh-elec-unit"), get("biz-elec-average")]
            : view === "consumption"
              ? [get("use-domestic")]
              : [],
    [view, e],
  );
  const hasRange = shown.length > 0,
    hasFuel = view === "household" || view === "business";
  const big = fuel === "electricity" ? "extra-large" : "very-large";
  return (
    <>
      <nav aria-label="Energy price sections" className="mt-6">
        <Pills
          label="Section"
          options={PRICE_VIEWS}
          value={view}
          onChange={(v) => onChange({ view: v })}
        />
      </nav>
      {hasFuel || hasRange ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
          {hasFuel ? (
            <Pills
              label="Fuel"
              options={
                [
                  { id: "electricity", label: "Electricity" },
                  { id: "gas", label: "Gas" },
                ] as const
              }
              value={fuel}
              onChange={(v) => onChange({ fuel: v })}
            />
          ) : null}
          {hasRange ? (
            <Pills
              label="Period"
              options={PRICE_RANGES.map((r) => ({
                id: r.id,
                label: r.label,
                disabled: !rangeAvailable(r.id, shown.slice(0, 1)),
                why:
                  r.years === 0
                    ? "These figures are published once a year"
                    : "The table does not go back this far",
              }))}
              value={range}
              onChange={(v) => onChange({ range: v })}
            />
          ) : null}
        </div>
      ) : null}
      {hasRange ? (
        <p className="mt-2 text-[12px] text-night-muted">
          Periods shorter than a year are switched off because these figures are published yearly.
          For half-hourly demand and the wholesale price, see{" "}
          <Link to="/live/energy" className="underline hover:text-electric-soft">
            Energy LIVE
          </Link>
          .
        </p>
      ) : null}

      <div className="mt-6 space-y-6">
        {view === "household" ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[`hh-${e}-unit`, `hh-${e}-fixed`, `hh-${e}-bill`].map((id) => (
                <PriceCard key={id} s={get(id)} today={today} />
              ))}
            </div>
            <Chart
              title={`Household ${fuel} unit price by year`}
              ids={[`hh-${e}-unit`]}
              labels={["Average unit price"]}
              range={range}
              today={today}
              note="The average price per unit across all payment types, including VAT. It is a yearly average of what suppliers charged, not today's price cap."
            />
            <Chart
              title={`Typical household ${fuel} bill by year`}
              ids={[`hh-${e}-bill`]}
              labels={["Typical yearly bill"]}
              range={range}
              today={today}
              note={
                <>
                  {get(`hh-${e}-bill`).tableTitle}. An estimate for a household using that fixed
                  amount: real bills depend on real usage. DESNZ's earlier years used a different
                  assumed usage and are not joined on.
                </>
              }
            />
          </>
        ) : null}
        {view === "business" ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[`biz-${e}-average`, `biz-${e}-very-small`, `biz-${e}-${big}`].map((id) => (
                <PriceCard key={id} s={get(id)} today={today} />
              ))}
            </div>
            <Chart
              title={`Business ${fuel} price by year`}
              ids={[`biz-${e}-average`, `biz-${e}-very-small`, `biz-${e}-${big}`]}
              labels={[
                "All sizes",
                "Very small users",
                fuel === "electricity" ? "Extra large users" : "Very large users",
              ]}
              range={range}
              today={today}
              note="Published statistical averages of what businesses paid under their contracts. They are not contract quotes and not wholesale market prices. Businesses are not covered by the household price cap."
            />
            <BandTable fuel={fuel} today={today} />
          </>
        ) : null}
        {view === "compare" ? (
          <>
            <p className="max-w-3xl rounded-lg border border-night-line bg-night-panel p-4 text-[13px] leading-relaxed text-night-muted">
              Read these with care: household prices include VAT and leave standing charges out;
              business prices include the Climate Change Levy and leave VAT out. The lines show each
              published series side by side and are not a like-for-like price gap.
            </p>
            <Chart
              title="Electricity: household and business price"
              ids={["hh-elec-unit", "biz-elec-average"]}
              labels={["Household unit price", "Business, all sizes"]}
              range={range}
              today={today}
            />
            <Chart
              title="Gas: household and business price"
              ids={["hh-gas-unit", "biz-gas-average"]}
              labels={["Household unit price", "Business, all sizes"]}
              range={range}
              today={today}
            />
            <Chart
              title="Household electricity and gas unit price"
              ids={["hh-elec-unit", "hh-gas-unit"]}
              labels={["Electricity", "Gas"]}
              range={range}
              today={today}
              note="Both per kWh. A kWh of gas and a kWh of electricity do different amounts of useful work, so the gap is not a saving."
            />
          </>
        ) : null}
        {view === "consumption" ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {["use-domestic", "use-industrial", "use-other", "use-total"].map((id) => (
                <PriceCard key={id} s={get(id)} today={today} />
              ))}
            </div>
            <Chart
              title="UK electricity consumption by type of user"
              ids={["use-domestic", "use-industrial", "use-other"]}
              labels={["Households", "Industry", "Commercial, public and other"]}
              range={range}
              today={today}
              note="Electricity delivered to final users each year, in terawatt hours. Household gas consumption is not in this table and is not shown."
            />
          </>
        ) : null}
        {view === "europe" ? <Europe /> : null}
        {view === "calculator" ? <Calculator /> : null}
      </div>

      <section
        aria-labelledby="pm-h"
        className="mt-10 max-w-3xl space-y-3 text-[14px] leading-relaxed text-night-muted"
      >
        <h2 id="pm-h" className="text-xl font-semibold text-night-fg">
          How to read these figures
        </h2>
        <p>
          UK figures are copied from the Department for Energy Security and Net Zero's published
          tables (Quarterly Energy Prices and Electricity since 1920), last copied{" "}
          {fmtDate(PRICES_COPIED_AT)}. Each figure is the publisher's own number; none is estimated,
          filled in or adjusted by UKStats. Open Government Licence v3.0.
        </p>
        <p>
          They are yearly statistics, published months after the year ends. They are not live
          prices, not the current Ofgem price cap and not a tariff anyone can buy. The live
          wholesale price on{" "}
          <Link to="/live/energy" className="underline hover:text-electric-soft">
            Energy LIVE
          </Link>{" "}
          is a different thing again: the half-hourly market price generators and suppliers trade
          at.
        </p>
        <p>
          Not on this page yet, because no verified, reusable feed has been connected: Ofgem price
          cap history, inflation-adjusted prices, yearly percentage changes, regional prices, gas
          consumption, business consumption by sector, and countries outside Europe.
        </p>
      </section>

      <section aria-labelledby="pc-h" className={`mt-10 ${PANEL}`}>
        <h2 id="pc-h" className="text-xl font-semibold">
          More from UKStats
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/live/energy">
              <Zap />
              Electricity live
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/live/energy/broadcast">
              <MonitorPlay />
              Broadcast view
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/live">
              <Radio />
              All LIVE modules
            </Link>
          </Button>
        </div>
        <ShareRow
          className="mt-4"
          path="/live/energy/prices"
          title="UK energy prices: household and business electricity and gas price history"
          sourceUrl={get("hh-elec-unit").url}
          sourceLabel="DESNZ"
        />
      </section>
    </>
  );
}
