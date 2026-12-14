import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Gamepad2,
  LoaderCircle,
  MonitorPlay,
  PoundSterling,
  Radio,
  Table2,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareRow } from "@/components/ShareRow";
import { energyHistoryQuery, energyNowQuery } from "@/lib/live/energy/energy.functions";
import { energySources, type EnergySourceId } from "@/lib/live/energy/sources";
import { fmtMeasured } from "@/lib/live/source";
import { FlowTable, MixBar, MixTable } from "./EnergyMix";
import { LiveChart } from "./LiveChart";
import { LiveMetric } from "./live-ui";
import { useNow, useTween } from "./live-hooks";
import { gw, gwh, hz, money, pct, whole } from "./energy-view";

export type Range = "1h" | "24h" | "7d" | "30d";
const RANGES: { id: Range; label: string }[] = [
  { id: "1h", label: "Last hour" },
  { id: "24h", label: "24 hours" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

export function EnergyDashboard({ range, onRange }: { range: Range; onRange: (r: Range) => void }) {
  const q = useQuery(energyNowQuery());
  const s = q.data;
  const now = useNow(s?.generatedAt ?? "1970-01-01T00:00:00Z");
  const hist = useQuery(energyHistoryQuery(range));
  const demandGw = useTween(s?.demand ? s.demand.mw : null);
  const freq = useTween(s?.frequency ? s.frequency.hz : null);

  if (!s) {
    return q.isError ? (
      <p
        role="alert"
        className="mt-8 rounded-xl border border-overdue/60 bg-overdue/10 p-5 text-[15px]"
      >
        The electricity readings could not be loaded just now. This page tries again every minute;
        nothing is shown in their place.
      </p>
    ) : (
      <p role="status" className="mt-8 flex items-center gap-3 text-night-muted">
        <LoaderCircle
          aria-hidden="true"
          className="size-5 animate-spin motion-reduce:animate-none"
        />
        Loading official readings…
      </p>
    );
  }

  const src = energySources(Number(s.today.slice(0, 4)));
  const today = s.today;
  const m = s.mix;
  const down = (Object.keys(s.health) as EnergySourceId[]).filter((k) => s.health[k].failed);
  const common = { now, today };
  const genMw = m ? m.transmissionMw + (m.solarMw ?? 0) : null;
  const net = m ? m.netImportsMw : null;
  const hasSolar = !!m && m.solarMw !== null;
  const shareNote = hasSolar
    ? "Share of all supply, including imports and estimated solar."
    : "Share of supply including imports. No solar estimate is available, so solar is left out.";

  return (
    <>
      {down.length || q.isError ? (
        <p
          role="status"
          className="mt-6 flex items-start gap-2 rounded-xl border border-ageing/60 bg-ageing/10 p-4 text-[14px] leading-snug"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ageing" />
          <span>
            {q.isError ? "This page could not reach UKStats on its last check. " : ""}
            {down.length
              ? `${[...new Set(down.map((k) => src[k].publisher))].join(" and ")} did not answer the last check (${down.map((k) => src[k].dataset).join("; ")}). `
              : ""}
            The last verified readings are shown with their own measurement times. Nothing is
            estimated in their place.
          </span>
        </p>
      ) : null}

      <section aria-labelledby="now-h" className="mt-8">
        <h2 id="now-h" className="text-xl font-semibold">
          Right now
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          <LiveMetric
            {...common}
            label="Electricity demand"
            value={demandGw !== null ? gw(demandGw) : null}
            unit="GW"
            unitSpoken="gigawatts"
            at={s.demand?.at ?? null}
            source={src.demand}
            note={
              s.demand
                ? `Average over the half hour from ${fmtMeasured(s.demand.at, today)} (settlement period ${s.demand.period}).`
                : undefined
            }
          />
          <LiveMetric
            {...common}
            label="Electricity generation"
            value={genMw !== null ? gw(genMw) : null}
            unit="GW"
            unitSpoken="gigawatts"
            at={m?.at ?? null}
            source={src.fuel}
            estimated={hasSolar}
            note={
              m
                ? hasSolar
                  ? `${gw(m.transmissionMw)} GW metered on the transmission system plus ${gw(m.solarMw!)} GW estimated solar.`
                  : "Metered on the transmission system only. No solar estimate is available."
                : undefined
            }
          />
          <LiveMetric
            {...common}
            label="Grid frequency"
            value={freq !== null ? hz(freq) : null}
            unit="Hz"
            unitSpoken="hertz"
            at={s.frequency?.at ?? null}
            source={src.frequency}
            note="The system is run to stay close to 50 Hz."
          />
          <LiveMetric
            {...common}
            label={net !== null && net < 0 ? "Net exports" : "Net imports"}
            value={net !== null ? gw(Math.abs(net)) : null}
            unit="GW"
            unitSpoken="gigawatts"
            at={m?.at ?? null}
            source={src.fuel}
            note={
              m
                ? `Imports ${gw(m.importsMw)} GW, exports ${gw(m.exportsMw)} GW across all interconnectors.`
                : undefined
            }
          />
          <LiveMetric
            {...common}
            label="Renewable share"
            value={m?.shares ? pct(m.shares.renewable) : null}
            unit="%"
            unitSpoken="percent"
            at={m?.at ?? null}
            source={src.fuel}
            estimated={hasSolar}
            note={`Wind, solar, hydro and biomass. ${shareNote}`}
          />
          <LiveMetric
            {...common}
            label="Low-carbon share"
            value={m?.shares ? pct(m.shares.lowCarbon) : null}
            unit="%"
            unitSpoken="percent"
            at={m?.at ?? null}
            source={src.fuel}
            estimated={hasSolar}
            note="Renewables plus nuclear."
          />
          <LiveMetric
            {...common}
            label="Fossil-fuel share"
            value={m?.shares ? pct(m.shares.fossil) : null}
            unit="%"
            unitSpoken="percent"
            at={m?.at ?? null}
            source={src.fuel}
            estimated={hasSolar}
            note="Gas, coal and oil generated in Great Britain."
          />
          <LiveMetric
            {...common}
            label="Carbon intensity"
            value={s.carbon ? whole(s.carbon.gPerKWh) : null}
            unit="gCO₂/kWh"
            unitSpoken="grams of carbon dioxide per kilowatt hour"
            at={s.carbon?.from ?? null}
            source={src.carbon}
            note={
              s.carbon
                ? `${s.carbon.kind === "actual" ? "Publisher's estimate of the actual value" : "Publisher's forecast"} for the half hour from ${fmtMeasured(s.carbon.from, today)}${s.carbon.index ? `; rated “${s.carbon.index}” by the publisher` : ""}.`
                : undefined
            }
          />
        </div>
      </section>

      <section aria-labelledby="today-h" className="mt-10">
        <h2 id="today-h" className="text-xl font-semibold">
          Today so far
        </h2>
        <p className="mt-1 text-[13px] text-night-muted">
          The London calendar day, {fmtMeasured(`${today}T12:00:00Z`).split(",")[0]}. Power (GW) is
          a rate at one moment; energy (GWh) is power added up over time.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-5">
          <LiveMetric
            {...common}
            label="Peak demand so far"
            value={s.demandToday ? gw(s.demandToday.peak.mw) : null}
            unit="GW"
            unitSpoken="gigawatts"
            at={s.demand?.at ?? null}
            source={src.demand}
            note={
              s.demandToday
                ? `Highest half-hour average published today, in the half hour from ${fmtMeasured(s.demandToday.peak.at, today)}.`
                : undefined
            }
          />
          <LiveMetric
            {...common}
            label="Minimum demand so far"
            value={s.demandToday ? gw(s.demandToday.min.mw) : null}
            unit="GW"
            unitSpoken="gigawatts"
            at={s.demand?.at ?? null}
            source={src.demand}
            note={
              s.demandToday
                ? `Lowest half-hour average published today, in the half hour from ${fmtMeasured(s.demandToday.min.at, today)}.`
                : undefined
            }
          />
          <LiveMetric
            {...common}
            label="Electricity consumed"
            value={s.demandToday ? gwh(s.demandToday.gwh) : null}
            unit="GWh"
            unitSpoken="gigawatt hours"
            at={s.demand?.at ?? null}
            source={src.demand}
            note={
              s.demandToday
                ? `National demand summed over ${s.demandToday.periods} published half-hour periods.`
                : undefined
            }
          />
          <LiveMetric
            {...common}
            label="Electricity generated"
            value={s.generatedToday ? gwh(s.generatedToday.gwh) : null}
            unit="GWh"
            unitSpoken="gigawatt hours"
            at={s.generatedToday?.to ?? null}
            source={src.fuel}
            note={
              s.generatedToday
                ? `Transmission-metered generation from ${fmtMeasured(s.generatedToday.from, today)} to ${fmtMeasured(s.generatedToday.to, today)}, from 5-minute readings${s.generatedToday.gapMin ? `; ${s.generatedToday.gapMin} minutes had no reading and are left out` : ""}. Solar on local networks is not included.`
                : undefined
            }
          />
          <LiveMetric
            {...common}
            label="Wholesale price"
            value={s.price ? money(s.price.price) : null}
            unit="£/MWh"
            unitSpoken="pounds per megawatt hour"
            at={s.price?.at ?? null}
            source={src.price}
            note={
              s.price
                ? `APX Market Index Price, settlement period ${s.price.period} on ${s.price.date}, from ${whole(s.price.volumeMWh)} MWh traded. Not a household tariff.`
                : undefined
            }
          />
        </div>
      </section>

      <section aria-labelledby="mix-h" className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-night-line bg-night-panel p-4 sm:p-5">
          <h2 id="mix-h" className="text-xl font-semibold">
            Generation mix
          </h2>
          {m ? (
            <>
              <p className="mt-1 font-mono text-[11px] text-night-muted">
                Measured {fmtMeasured(m.at, today)} · {src.fuel.publisher}
                {hasSolar && s.solar
                  ? ` · solar estimate ${fmtMeasured(s.solar.at, today)}, ${src.solar.publisher}`
                  : ""}
              </p>
              <div className="mt-4">
                <MixBar mix={m} />
              </div>
              <div className="mt-3">
                <MixTable mix={m} />
              </div>
              <p className="mt-3 text-[12px] leading-snug text-night-muted">
                Each megawatt is counted once. Imports are not generation; pumped storage counts
                only while it is generating
                {m.pumpingMw > 0 ? ` (it is currently drawing ${gw(m.pumpingMw)} GW to pump)` : ""}.
                Battery storage is not reported separately by the publisher.
              </p>
            </>
          ) : (
            <p className="mt-3 text-night-muted">No verified generation reading is available.</p>
          )}
        </div>
        <div className="min-w-0 rounded-xl border border-night-line bg-night-panel p-4 sm:p-5">
          <h2 className="text-xl font-semibold">Imports and exports</h2>
          {m && m.flows.length ? (
            <>
              <p className="mt-1 font-mono text-[11px] text-night-muted">
                Measured {fmtMeasured(m.at, today)} · {src.fuel.publisher}
              </p>
              <div className="mt-3">
                <FlowTable flows={m.flows} />
              </div>
              <p className="mt-3 text-[12px] leading-snug text-night-muted">
                Flows between Great Britain and its neighbours. Northern Ireland is part of the UK
                but on a separate electricity system, so it appears here as a connection.
              </p>
            </>
          ) : (
            <p className="mt-3 text-night-muted">
              No verified interconnector reading is available.
            </p>
          )}
        </div>
      </section>

      <section
        aria-labelledby="chart-h"
        className="mt-10 rounded-xl border border-night-line bg-night-panel p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="chart-h" className="text-xl font-semibold">
            {range === "1h" ? "Supply to the grid" : "Electricity demand"} history
          </h2>
          <div role="group" aria-label="Chart period" className="flex flex-wrap gap-1.5">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={range === r.id}
                onClick={() => onRange(r.id)}
                className={`min-h-11 rounded-md border px-3 font-mono text-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric ${range === r.id ? "border-electric bg-electric/20 text-night-fg" : "border-night-line text-night-muted hover:text-night-fg"}`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-[12px] text-night-muted">
          {range === "1h"
            ? "Half-hour demand has too few readings for one hour, so this view shows generation plus net imports from 5-minute readings instead."
            : "National demand, one reading per half hour. Missing periods are left as gaps."}{" "}
          Source: {hist.data ? src[hist.data.source].publisher : "Elexon"}.
        </p>
        <div className="mt-4">
          {hist.data ? (
            <LiveChart
              points={hist.data.points}
              stepMs={hist.data.stepMs}
              today={today}
              label={
                range === "1h"
                  ? "Generation plus net imports, Great Britain"
                  : "National electricity demand, Great Britain"
              }
            />
          ) : hist.isError ? (
            <p role="alert" className="font-mono text-[12px] text-night-muted">
              This period could not be loaded. It will be tried again shortly.
            </p>
          ) : (
            <p role="status" className="flex h-[200px] items-center gap-2 text-night-muted">
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
              Loading published readings…
            </p>
          )}
        </div>
      </section>

      <section
        aria-labelledby="cta-h"
        className="mt-10 rounded-xl border border-night-line bg-night-panel p-4 sm:p-5"
      >
        <h2 id="cta-h" className="text-xl font-semibold">
          More from UKStats
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/live/energy/prices">
              <PoundSterling />
              Energy prices &amp; bills history
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/live/energy/broadcast">
              <MonitorPlay />
              Full-screen broadcast view
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/live">
              <Radio />
              All LIVE modules
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/register">
              <Table2 />
              All UK statistics
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/games">
              <Gamepad2 />
              Stats games &amp; leaderboards
            </Link>
          </Button>
        </div>
        <ShareRow
          className="mt-4"
          path="/live/energy"
          title="Great Britain's electricity, live — demand, generation mix and grid frequency"
          sourceUrl={src.fuel.url}
          sourceLabel="Elexon"
        />
      </section>

      <section
        aria-labelledby="explain-h"
        className="mt-10 max-w-3xl space-y-3 text-[15px] leading-relaxed text-night-muted"
      >
        <h2 id="explain-h" className="text-xl font-semibold text-night-fg">
          What these numbers mean
        </h2>
        <p>
          <strong className="text-night-fg">Demand</strong> is how much electricity Great Britain is
          using, measured in gigawatts (GW). It rises in the morning, peaks in the early evening and
          is lowest overnight.
        </p>
        <p>
          <strong className="text-night-fg">Generation by source</strong> shows where that
          electricity is coming from: wind, solar, nuclear, gas, biomass, hydro and imports from
          neighbouring countries through undersea cables called interconnectors.
        </p>
        <p>
          <strong className="text-night-fg">Grid frequency</strong> shows the balance between supply
          and demand. It is held close to 50 hertz; it dips when demand runs ahead of supply and
          rises when supply runs ahead.
        </p>
        <p>
          <strong className="text-night-fg">Carbon intensity</strong> is how much carbon dioxide is
          released for each kilowatt hour of electricity used. It falls when more electricity comes
          from wind, solar and nuclear.
        </p>
        <p>
          These figures cover <strong className="text-night-fg">Great Britain</strong> (England,
          Scotland and Wales). Northern Ireland shares an electricity system with the Republic of
          Ireland and is not included in the totals.
        </p>
      </section>

      <section id="methodology" aria-labelledby="method-h" className="mt-10">
        <h2 id="method-h" className="text-xl font-semibold">
          Methodology and data sources
        </h2>
        <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-night-muted">
          Every figure on this page comes from the publishers below. UKStats shows a reading with
          the time it was measured. If a publisher stops answering, the last verified reading stays
          on screen marked “Delayed · stale”. No figure is simulated, smoothed or filled in.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(Object.keys(src) as EnergySourceId[]).map((k) => {
            const i = src[k];
            return (
              <article
                key={k}
                className="rounded-xl border border-night-line bg-night-panel p-4 text-[13px] leading-snug"
              >
                <h3 className="text-[15px] font-semibold">{i.dataset}</h3>
                <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-night-muted">
                  <dt className="font-mono text-[11px] uppercase tracking-wider">Publisher</dt>
                  <dd>
                    <a
                      className="underline underline-offset-2 hover:text-electric-soft"
                      href={i.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {i.publisher}
                    </a>
                  </dd>
                  <dt className="font-mono text-[11px] uppercase tracking-wider">Updates</dt>
                  <dd>{i.cadenceLabel}</dd>
                  <dt className="font-mono text-[11px] uppercase tracking-wider">Covers</dt>
                  <dd>{i.coverage}</dd>
                  <dt className="font-mono text-[11px] uppercase tracking-wider">Limits</dt>
                  <dd>{i.limits}</dd>
                  <dt className="font-mono text-[11px] uppercase tracking-wider">Licence</dt>
                  <dd>
                    <a
                      className="underline underline-offset-2 hover:text-electric-soft"
                      href={i.licenceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {i.licence}
                    </a>{" "}
                    — {i.attribution}
                  </dd>
                  <dt className="font-mono text-[11px] uppercase tracking-wider">Last checked</dt>
                  <dd>
                    {s.health[k].fetchedAt
                      ? fmtMeasured(s.health[k].fetchedAt, today)
                      : "No successful check yet"}
                    {s.health[k].failed ? " — last check failed" : ""}
                  </dd>
                </dl>
              </article>
            );
          })}
        </div>
        <h3 className="mt-6 text-[15px] font-semibold">How the calculated figures are made</h3>
        <ul className="mt-2 max-w-3xl list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-night-muted">
          <li>
            <strong className="text-night-fg">Generation</strong> is every generator metered on the
            transmission system, plus Sheffield Solar's estimate of solar when one is available
            within 90 minutes of the reading.
          </li>
          <li>
            <strong className="text-night-fg">Shares</strong> are each source divided by total
            supply: generation, estimated solar and imports. Exports and pumped-storage pumping are
            not subtracted from any source.
          </li>
          <li>
            <strong className="text-night-fg">Net imports</strong> are imports minus exports across
            every interconnector the publisher reports.
          </li>
          <li>
            <strong className="text-night-fg">Electricity consumed today</strong> is each published
            half-hour demand average multiplied by half an hour, added up.
          </li>
          <li>
            <strong className="text-night-fg">Electricity generated today</strong> is the area under
            the 5-minute generation readings since midnight in London. A stretch of more than 15
            minutes with no reading is left out and stated.
          </li>
          <li>
            <strong className="text-night-fg">Status labels</strong>: Live means the reading is
            within its normal publishing interval; Estimated means the publisher's own figure is a
            model or forecast; Delayed means the reading is older than expected; Historical means it
            is more than a day old; Unavailable means there is no verified reading.
          </li>
          <li>
            Times are shown in UK time. Readings are stored in UTC, so days when the clocks change
            (46 or 50 half-hour periods) are handled by the publisher's own settlement date.
          </li>
        </ul>
      </section>
    </>
  );
}
