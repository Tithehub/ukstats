import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Globe2, LoaderCircle, MonitorPlay, Trophy } from "lucide-react";
import { ClockText } from "@/components/ClockText";
import { Sparkline } from "@/components/home/NightPieces";
import { MixBar } from "@/components/live/EnergyMix";
import { LiveMetric, useNow } from "@/components/live/live-ui";
import { gw, hz, money, pct, whole } from "@/components/live/energy-view";
import { energyNowQuery } from "@/lib/live/energy/energy.functions";
import { energySources } from "@/lib/live/energy/sources";
import { fmtValue, latestPoint, priceSeries } from "@/lib/live/energy/prices";
import { ageLabel, dueLabel, fmtDate, freshnessOf, type Category, type Metric, type StatsPayload } from "@/lib/uk-stats";

const PANEL = "rounded-md border border-night-line bg-night-panel";
const H = "font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-night-muted";
const DIR = { up: "▲ up", down: "▼ down", flat: "■ level" } as const;
const FRESH = { fresh: "bg-fresh", ageing: "bg-ageing", overdue: "bg-overdue", unknown: "bg-night-muted" } as const;

/** Compact statistic: published value, how often it is published, change, source, period, age and next release. */
export function StatTile({ m }: { m: Metric }) {
  const f = freshnessOf(m);
  if (m.value == null) return (
    <article className={`${PANEL} flex min-w-0 flex-col gap-1.5 border-dashed p-3`}>
      <h3 className="text-[12.5px] font-medium leading-snug">{m.title}</h3>
      <p className="font-mono text-[15px] font-semibold text-night-muted">{m.emptyLabel ?? "No figure available"}</p>
      <p className="mt-auto font-mono text-[10.5px] leading-relaxed text-night-muted [overflow-wrap:anywhere]">The publisher did not answer the last check, so nothing is shown in its place. <a href={m.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-night-line underline-offset-2 hover:text-night-fg">{m.source}</a></p>
    </article>
  );
  return (
    <article className={`${PANEL} flex min-w-0 flex-col gap-1.5 p-3`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <h3 className="min-w-0 text-[12.5px] font-medium leading-snug">
          <Link to="/explained/$metricId" params={{ metricId: m.id }} className="hover:underline focus-visible:outline-2 focus-visible:outline-electric">{m.title}</Link>
        </h3>
        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-night-muted"><span aria-hidden="true" className={`size-1.5 rounded-full ${FRESH[f]}`} /><span className="max-[419px]:sr-only">{f === "unknown" ? "current" : f}</span></span>
      </div>
      <p className="font-mono text-[22px] font-semibold leading-tight tracking-tight tabular-nums [overflow-wrap:anywhere]">{m.value}</p>
      {m.change ? <p className="font-mono text-[11px] text-night-muted">{DIR[m.change.dir]} · {m.change.label}</p> : null}
      {m.spark?.length > 1 ? <Sparkline points={m.spark} /> : null}
      <p className="mt-auto font-mono text-[10.5px] leading-relaxed text-night-muted [overflow-wrap:anywhere]">
        <a href={m.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-night-line underline-offset-2 hover:text-night-fg">{m.source}</a>
        {" · "}{m.period ?? fmtDate(m.asOf)} · {m.cadence}<br />
        <ClockText>{ageLabel(m.asOf)}</ClockText>{m.nextDue ? <> · next <ClockText>{dueLabel(m.nextDue)}</ClockText></> : null}
        {m.hasHistory ? <> · <Link to="/history/$metricId" params={{ metricId: m.id }} className="underline decoration-night-line underline-offset-2 hover:text-night-fg">history</Link></> : null}
      </p>
    </article>
  );
}

function Section({ id, title, more, children }: { id: string; title: string; more?: ReactNode; children: ReactNode }) {
  return (
    <section id={`v2-${id}`} aria-labelledby={`v2-${id}-h`} className="mt-5 scroll-mt-32">
      <div className="mb-2 flex items-baseline justify-between gap-3 border-b border-night-line pb-1.5">
        <h2 id={`v2-${id}-h`} className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {more}
      </div>
      {children}
    </section>
  );
}

const more = "inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-night-muted hover:text-night-fg";
const All = ({ category, label = "See all" }: { category: Category; label?: string }) => <Link to="/register" search={{ category, q: undefined }} className={more}>{label}<ArrowRight aria-hidden="true" className="size-3" /></Link>;
const GRID = "grid grid-cols-2 gap-2 lg:grid-cols-3 2xl:grid-cols-4";

const GROUPS: { id: string; title: string; category: Category; ids: string[] }[] = [
  { id: "economy", title: "Economy", category: "Finance", ids: ["uk-national-debt", "uk-debt-gdp", "uk-gdp", "uk-cpi", "uk-unemployment", "uk-average-weekly-earnings", "uk-total-receipts", "uk-welfare-bill"] },
  { id: "population", title: "Population & migration", category: "Population & migration", ids: ["uk-population", "uk-net-migration", "uk-ltim-immigration", "uk-ltim-emigration"] },
  { id: "housing", title: "Housing", category: "Housing", ids: ["uk-house-prices", "uk-cpi-rents", "uk-council-tax-rate"] },
  { id: "society", title: "Society & security", category: "Crime", ids: ["uk-street-crime", "uk-threat-level", "uk-small-boats-week"] },
  { id: "environment", title: "Environment & alerts", category: "National alerts", ids: ["uk-metoffice-warnings", "uk-flood-warnings"] },
];

function LondonClock({ initial }: { initial: string }) {
  const [now, setNow] = useState(() => new Date(initial));
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);
  return <ClockText>{new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(now)}</ClockText>;
}

function EnergyNow() {
  const q = useQuery(energyNowQuery());
  const s = q.data;
  const now = useNow(s?.generatedAt ?? "1970-01-01T00:00:00Z");
  if (!s) return q.isError
    ? <p role="alert" className={`${PANEL} p-3 text-[13px]`}>The electricity readings could not be loaded just now. Nothing is shown in their place.</p>
    : <p role="status" className={`${PANEL} flex items-center gap-2 p-3 text-[13px] text-night-muted`}><LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />Loading official readings…</p>;
  const src = energySources(Number(s.today.slice(0, 4)));
  const m = s.mix, c = { now, today: s.today };
  const hasSolar = !!m && m.solarMw !== null;
  return (
    <>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-3">
        <LiveMetric {...c} label="Electricity demand" value={s.demand ? gw(s.demand.mw) : null} unit="GW" unitSpoken="gigawatts" at={s.demand?.at ?? null} source={src.demand} />
        <LiveMetric {...c} label="Generation" value={m ? gw(m.transmissionMw + (m.solarMw ?? 0)) : null} unit="GW" unitSpoken="gigawatts" at={m?.at ?? null} source={src.fuel} estimated={hasSolar} />
        <LiveMetric {...c} label="Renewable share" value={m?.shares ? pct(m.shares.renewable) : null} unit="%" unitSpoken="percent" at={m?.at ?? null} source={src.fuel} estimated={hasSolar} />
        <LiveMetric {...c} label="Carbon intensity" value={s.carbon ? whole(s.carbon.gPerKWh) : null} unit="gCO₂/kWh" unitSpoken="grams of carbon dioxide per kilowatt hour" at={s.carbon?.from ?? null} source={src.carbon} />
        <LiveMetric {...c} label="Wholesale price" value={s.price ? money(s.price.price) : null} unit="£/MWh" unitSpoken="pounds per megawatt hour" at={s.price?.at ?? null} source={src.price} />
        <LiveMetric {...c} label="Grid frequency" value={s.frequency ? hz(s.frequency.hz) : null} unit="Hz" unitSpoken="hertz" at={s.frequency?.at ?? null} source={src.frequency} />
      </div>
      {m ? <div className="mt-2"><MixBar mix={m} /><p className="mt-1 font-mono text-[10.5px] text-night-muted">Generation mix right now: {m.items.filter((i) => i.mw > 0).slice(0, 5).map((i) => `${i.label} ${pct(i.share)}%`).join(" · ")}</p></div> : null}
    </>
  );
}

const PRICE_IDS = ["hh-elec-bill", "hh-gas-bill", "biz-elec-average", "biz-gas-average"];

function EnergyPricesRow() {
  return (
    <div className={GRID}>
      {PRICE_IDS.map((id) => {
        const s = priceSeries(id), last = s ? latestPoint(s) : null;
        if (!s || !last) return null;
        return (
          <article key={id} className={`${PANEL} flex min-w-0 flex-col gap-1.5 p-3`}>
            <h3 className="text-[12.5px] font-medium leading-snug">{s.label}</h3>
            <p className="font-mono text-[22px] font-semibold leading-tight tracking-tight tabular-nums">{fmtValue(last[1], s.unit)}<span className="ml-1 text-[12px] font-medium text-night-muted">{s.unit}</span></p>
            <p className="mt-auto font-mono text-[10.5px] leading-relaxed text-night-muted">
              <a href={s.url} target="_blank" rel="noreferrer" className="underline decoration-night-line underline-offset-2 hover:text-night-fg">{s.publisher} · {s.table}</a> · year {last[0]} · yearly statistic<br />{s.coverage} · published {fmtDate(s.published)}
            </p>
          </article>
        );
      })}
    </div>
  );
}

export function V2Dashboard({ data }: { data: StatsPayload }) {
  const by = (id: string) => data.metrics.find((m) => m.id === id);
  const published = data.metrics.filter((m) => m.value != null).length;
  return (
    <>
      <div className={`${PANEL} flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 font-mono text-[11px] text-night-muted`}>
        <h1 className="font-sans text-[15px] font-semibold tracking-tight text-night-fg">United Kingdom<span className="sr-only"> — live official statistics dashboard</span></h1>
        <span>London · <LondonClock initial={data.fetchedAt} /></span>
        <span><span aria-hidden="true" className="mr-1 inline-block size-1.5 rounded-full bg-fresh" />{published} of {data.metrics.length} official figures published</span>
        <span>checked {fmtDate(data.fetchedAt)}</span>
        <Link to="/status" className="underline decoration-night-line underline-offset-2 hover:text-night-fg">source availability</Link>
      </div>

      {GROUPS.slice(0, 1).map((g) => <Section key={g.id} id={g.id} title={g.title} more={<All category={g.category} />}><div className={GRID}>{g.ids.map(by).map((m) => m ? <StatTile key={m.id} m={m} /> : null)}</div></Section>)}

      <Section id="energy" title="Electricity right now — Great Britain" more={<Link to="/live/energy" className={more}>Full live dashboard<ArrowRight aria-hidden="true" className="size-3" /></Link>}>
        <EnergyNow />
      </Section>
      <Section id="energy-prices" title="Energy prices — yearly statistics, not live" more={<Link to="/live/energy/prices" className={more}>Price history & calculator<ArrowRight aria-hidden="true" className="size-3" /></Link>}>
        <EnergyPricesRow />
      </Section>

      {GROUPS.slice(1).map((g) => <Section key={g.id} id={g.id} title={g.title} more={<All category={g.category} />}><div className={GRID}>{g.ids.map(by).map((m) => m ? <StatTile key={m.id} m={m} /> : null)}</div></Section>)}

      <Section id="global" title="Global">
        <div className="grid gap-2 sm:grid-cols-3">
          <Link to="/globe" search={{ ind: "none", official: true, acled: true, c: "" }} className={`${PANEL} flex items-center gap-3 p-3 text-[13px] hover:border-electric`}><Globe2 aria-hidden="true" className="size-5 shrink-0" /><span><b className="block">Interactive globe</b><span className="text-night-muted">Official travel advice, flights, migration</span></span></Link>
          <Link to="/world" search={{ figure: undefined }} className={`${PANEL} flex items-center gap-3 p-3 text-[13px] hover:border-electric`}><Trophy aria-hidden="true" className="size-5 shrink-0" /><span><b className="block">World rankings</b><span className="text-night-muted">200+ countries, World Bank figures</span></span></Link>
          <Link to="/compare-countries" search={{ metric: "hicp" }} className={`${PANEL} flex items-center gap-3 p-3 text-[13px] hover:border-electric`}><MonitorPlay aria-hidden="true" className="size-5 shrink-0" /><span><b className="block">Compare countries</b><span className="text-night-muted">Side by side, same source</span></span></Link>
        </div>
      </Section>
    </>
  );
}

/** Right-hand panel: what was just published, what is due, today's challenge and the broadcast. */
export function V2Side({ data }: { data: StatsPayload }) {
  const ok = data.metrics.filter((m) => m.value != null && m.asOf);
  const at = Date.parse(data.fetchedAt);
  const latest = [...ok].sort((a, b) => Date.parse(b.asOf!) - Date.parse(a.asOf!)).slice(0, 6);
  const due = ok.filter((m) => m.nextDue && Date.parse(m.nextDue) >= at).sort((a, b) => Date.parse(a.nextDue!) - Date.parse(b.nextDue!)).slice(0, 6);
  const row = (m: Metric, right: ReactNode) => (
    <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b border-night-line/50 py-1.5 text-[12.5px] last:border-0">
      <Link to="/explained/$metricId" params={{ metricId: m.id }} className="min-w-0 truncate hover:underline">{m.title}</Link>
      <span className="shrink-0 font-mono text-[11px] text-night-muted">{right}</span>
    </li>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
      <section aria-labelledby="v2-latest"><h2 id="v2-latest" className={H}>Latest official releases</h2><ul className="mt-1">{latest.map((m) => row(m, <>{m.value} · {fmtDate(m.asOf)}</>))}</ul></section>
      <section aria-labelledby="v2-due"><h2 id="v2-due" className={H}>Upcoming releases</h2><ul className="mt-1">{due.map((m) => row(m, fmtDate(m.nextDue)))}</ul><Link to="/calendar" className={`${more} mt-1`}>Release calendar<ArrowRight aria-hidden="true" className="size-3" /></Link></section>
      <section aria-labelledby="v2-play" className={`${PANEL} p-3`}><h2 id="v2-play" className={H}>Daily challenge</h2><p className="mt-1 text-[13px]">Daily 5 — five questions built from published figures.</p><Link to="/games/daily" className={`${more} mt-1`}>Play today's round<ArrowRight aria-hidden="true" className="size-3" /></Link></section>
      <section aria-labelledby="v2-tv" className={`${PANEL} p-3`}><h2 id="v2-tv" className={H}>Broadcast</h2><p className="mt-1 text-[13px]">UKStats Live, 24/7. The same figures, full screen.</p><div className="mt-1 flex flex-wrap gap-x-4"><Link to="/live" className={more}>Watch live<ArrowRight aria-hidden="true" className="size-3" /></Link><Link to="/live/energy/broadcast" className={more}>Energy full screen<ArrowRight aria-hidden="true" className="size-3" /></Link></div></section>
    </div>
  );
}
