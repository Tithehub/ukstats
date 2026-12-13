import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { getSponsorBannerBoard } from "@/lib/banner.functions";
import { COUNTRIES } from "@/lib/countries";
import { regionFromPath, sponsorsForRegion } from "@/lib/sponsor-visibility";
import { energyHistoryQuery, energyNowQuery } from "@/lib/live/energy/energy.functions";
import { energySources } from "@/lib/live/energy/sources";
import { fmtMeasured, sourceStatus, type LiveSourceInfo } from "@/lib/live/source";
import { MixBar } from "./EnergyMix";
import { LiveChart } from "./LiveChart";
import { FreshnessBadge, useTween } from "./live-ui";
import { FUEL_BG, gw, gw1, hz, money, mwText, pct, whole } from "./energy-view";

const W = 1920, H = 1080;
const CLOCK = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/London", hour12: false, timeZoneName: "short" });
const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

function Tile({ label, value, unit, at, source, estimated, now, today, sub }: {
  label: string; value: string | null; unit: string; at: string | null; source: LiveSourceInfo; estimated?: boolean; now: number; today: string; sub?: string;
}) {
  const status = value === null ? "unavailable" : sourceStatus(source, at, now, estimated);
  return (
    <div className="flex min-w-0 flex-col justify-between rounded-2xl border-2 border-night-line bg-night-panel px-6 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-[26px] font-medium text-night-muted">{label}</p>
        <FreshnessBadge status={status} big />
      </div>
      <p className="font-mono text-[84px] font-semibold leading-none tracking-tight">{value ?? "—"}{value !== null ? <span className="ml-3 text-[34px] font-medium text-night-muted">{unit}</span> : null}</p>
      <p className="truncate font-mono text-[20px] text-night-muted">{value === null ? "No verified reading" : `${fmtMeasured(at, today)} · ${source.publisher}`}{sub ? ` · ${sub}` : ""}</p>
    </div>
  );
}

/** Fixed 1920×1080 canvas scaled to the window: for TVs and an OBS browser source. Runs unattended and never reloads the page. */
export function EnergyBroadcast() {
  const q = useQuery(energyNowQuery());
  const hist = useQuery(energyHistoryQuery("24h"));
  const { data: sponsorRows } = useQuery({
    queryKey: ["stream-sponsors"], refetchInterval: 15 * 60_000, staleTime: 15 * 60_000,
    queryFn: async () => (await getSponsorBannerBoard({ data: { environment: "live" } })).sponsors,
  });
  const sponsors = useMemo(() => sponsorsForRegion(sponsorRows ?? [], regionFromPath("/", COUNTRIES.map((c) => c.code))), [sponsorRows]);

  const [fit, setFit] = useState({ k: 1, x: 0, y: 0 });
  useEffect(() => {
    const f = () => { const k = Math.min(innerWidth / W, innerHeight / H); setFit({ k, x: (innerWidth - W * k) / 2, y: (innerHeight - H * k) / 2 }); };
    f(); addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => { setClock(Date.now()); const t = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(t); }, []);

  const s = q.data;
  const now = clock ?? (s ? Date.parse(s.generatedAt) : 0);
  const today = s?.today ?? "";
  const src = energySources(s ? Number(s.today.slice(0, 4)) : new Date(now || Date.now()).getUTCFullYear());
  const m = s?.mix ?? null;
  const demand = useTween(s?.demand ? s.demand.mw : null);
  const freq = useTween(s?.frequency ? s.frequency.hz : null);
  const hasSolar = !!m && m.solarMw !== null;
  const sponsor = sponsors.length ? sponsors[Math.floor(now / 20_000) % sponsors.length] : null;
  const lastOk = s ? Object.values(s.health).map((h) => h.fetchedAt).filter((v): v is string => !!v).sort().pop() ?? null : null;
  const trouble = q.isError || (s ? Object.values(s.health).some((h) => h.failed) : false);

  return (
    <div className="theme-dark dark fixed inset-0 z-50 overflow-hidden bg-night">
      <div data-frame className="absolute left-0 top-0 origin-top-left overflow-hidden bg-night font-sans text-night-fg" style={{ width: W, height: H, transform: `scale(${fit.k})`, left: fit.x, top: fit.y }}>
        <header className="absolute inset-x-0 top-0 flex h-[100px] items-center justify-between border-b-2 border-night-line bg-night-panel px-10">
          <div className="flex items-baseline gap-5">
            <p className="text-[52px] font-black tracking-tight">UKStats <span className="text-electric">LIVE</span></p>
            <p className="text-[32px] font-medium text-night-muted">Energy · Great Britain's electricity</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[44px] font-semibold leading-none">{clock ? CLOCK.format(clock) : "--:--:--"}</p>
            <p className="mt-1 text-[22px] text-night-muted">{clock ? DAY.format(clock) : ""}</p>
          </div>
        </header>

        <main className="absolute inset-x-0 top-[100px] grid h-[900px] grid-cols-[640px_720px_1fr] gap-5 p-5">
          <section className="grid min-h-0 grid-rows-4 gap-4">
            <Tile now={now} today={today} label="Demand" value={demand !== null ? gw(demand) : null} unit="GW" at={s?.demand?.at ?? null} source={src.demand} sub="half-hour average" />
            <Tile now={now} today={today} label="Grid frequency" value={freq !== null ? hz(freq) : null} unit="Hz" at={s?.frequency?.at ?? null} source={src.frequency} />
            <Tile now={now} today={today} label="Renewable share" value={m?.shares ? pct(m.shares.renewable) : null} unit="%" at={m?.at ?? null} source={src.fuel} estimated={hasSolar} sub={hasSolar ? "incl. estimated solar" : "no solar estimate"} />
            <div className="grid min-h-0 grid-cols-2 gap-4">
              <div className="flex min-w-0 flex-col justify-between rounded-2xl border-2 border-night-line bg-night-panel px-5 py-4">
                <p className="text-[24px] font-medium text-night-muted">Carbon intensity</p>
                <p className="font-mono text-[60px] font-semibold leading-none">{s?.carbon ? whole(s.carbon.gPerKWh) : "—"}<span className="ml-2 text-[22px] font-medium text-night-muted">gCO₂/kWh</span></p>
                <p className="truncate font-mono text-[18px] text-night-muted">{s?.carbon ? `${s.carbon.kind === "actual" ? "Estimate" : "Forecast"} · ${fmtMeasured(s.carbon.from, today)}` : "No verified reading"}</p>
              </div>
              <div className="flex min-w-0 flex-col justify-between rounded-2xl border-2 border-night-line bg-night-panel px-5 py-4">
                <p className="text-[24px] font-medium text-night-muted">Wholesale price</p>
                <p className="whitespace-nowrap font-mono text-[50px] font-semibold leading-none">{s?.price ? `£${money(s.price.price)}` : "—"}<span className="ml-1 text-[20px] font-medium text-night-muted">/MWh</span></p>
                <p className="truncate font-mono text-[18px] text-night-muted">{s?.price ? `APX index · ${fmtMeasured(s.price.at, today)}` : "No verified reading"}</p>
              </div>
            </div>
          </section>

          <section className="grid min-h-0 grid-rows-[1fr_330px] gap-4">
            <div className="flex min-h-0 flex-col rounded-2xl border-2 border-night-line bg-night-panel px-6 py-4">
              <div className="flex items-baseline justify-between">
                <h2 className="text-[30px] font-semibold">Generation mix</h2>
                <p className="font-mono text-[20px] text-night-muted">{m ? `${gw1(m.transmissionMw + (m.solarMw ?? 0))} GW generating · ${fmtMeasured(m.at, today)}` : "No verified reading"}</p>
              </div>
              {m ? (
                <>
                  <div className="mt-3"><MixBar mix={m} tall /></div>
                  <ul className="mt-3 flex min-h-0 flex-1 flex-col justify-around">
                    {m.items.filter((i) => i.mw > 0).slice(0, 9).map((i) => (
                      <li key={i.key} className="grid grid-cols-[auto_minmax(0,1fr)_150px_120px] items-center gap-4 text-[27px] leading-none">
                        <span aria-hidden="true" className={`size-5 rounded-sm ${FUEL_BG[i.key] ?? "bg-fuel-other"}`} />
                        <span className="truncate">{i.label}{i.estimated ? <span className="ml-2 font-mono text-[15px] uppercase text-electric-soft">est.</span> : null}</span>
                        <span className="text-right font-mono tabular-nums text-night-muted">{gw1(i.mw)} GW</span>
                        <span className="text-right font-mono font-semibold tabular-nums">{pct(i.share)}%</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
            <div className="min-h-0 rounded-2xl border-2 border-night-line bg-night-panel px-6 py-4">
              <h2 className="text-[26px] font-semibold">Demand, last 24 hours <span className="font-mono text-[18px] font-normal text-night-muted">· GW · Elexon</span></h2>
              <div className="mt-1 [&_figcaption]:hidden [&_text]:text-[15px]">
                {hist.data ? <LiveChart points={hist.data.points} stepMs={hist.data.stepMs} today={today} label="National electricity demand, last 24 hours" height={215} stroke={3} /> : null}
              </div>
            </div>
          </section>

          <section className="grid min-h-0 grid-rows-[1fr_auto] gap-4">
            <div className="flex min-h-0 flex-col rounded-2xl border-2 border-night-line bg-night-panel px-6 py-4">
              <h2 className="text-[30px] font-semibold">Imports &amp; exports</h2>
              <p className="font-mono text-[20px] text-night-muted">{m ? `Net ${m.netImportsMw < 0 ? "export" : "import"} ${gw(Math.abs(m.netImportsMw))} GW · ${fmtMeasured(m.at, today)} · Elexon` : "No verified reading"}</p>
              <ul className="mt-3 flex flex-1 flex-col justify-around">
                {(m?.flows ?? []).slice(0, 10).map((f) => (
                  <li key={f.code} className="grid grid-cols-[minmax(0,1fr)_84px_126px] items-center gap-3 text-[23px]">
                    <span className="truncate">{f.name} <span className="text-[18px] text-night-muted">{f.country}</span></span>
                    <span className={`font-mono text-[18px] uppercase ${f.mw > 0 ? "text-fresh" : f.mw < 0 ? "text-electric-soft" : "text-night-muted"}`}>{f.mw > 0 ? "Import" : f.mw < 0 ? "Export" : "No flow"}</span>
                    <span className="whitespace-nowrap text-right font-mono tabular-nums">{mwText(Math.abs(f.mw))} MW</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4">
              <div className="flex min-w-0 flex-col justify-center rounded-2xl border-2 border-night-line bg-night-panel px-5 py-4">
                <p className="inline-flex w-fit rounded bg-sponsor-tag px-2 py-0.5 font-mono text-[15px] font-semibold uppercase tracking-wider text-sponsor-tag-foreground">{sponsor ? "Sponsored by" : "Sponsor this broadcast"}</p>
                {sponsor ? (
                  <>
                    <p className="mt-2 truncate text-[32px] font-semibold">{sponsor.name}</p>
                    {sponsor.tagline ? <p className="line-clamp-2 text-[20px] leading-snug text-night-muted">{sponsor.tagline}</p> : null}
                  </>
                ) : <p className="mt-2 text-[24px] leading-snug text-night-muted">ukstats.co.uk/advertise</p>}
              </div>
              <div className="flex flex-col items-center gap-1 rounded-2xl border-2 border-night-line bg-white p-3">
                <QRCodeSVG value="https://ukstats.co.uk/live/energy" size={132} />
                <p className="font-mono text-[13px] font-semibold text-black">Open on your phone</p>
              </div>
            </div>
          </section>
        </main>

        <footer className="absolute inset-x-0 bottom-0 flex h-[80px] items-center justify-between gap-8 border-t-2 border-night-line bg-night-panel px-10">
          <p className="min-w-0 font-mono text-[15px] leading-snug text-night-muted"><span className="block truncate">{src.fuel.attribution} Great Britain only.</span><span className="block truncate">{src.carbon.attribution} {src.solar.attribution}</span></p>
          <p className={`shrink-0 font-mono text-[18px] ${trouble ? "text-ageing" : "text-night-muted"}`}>{trouble ? "A source did not answer · last verified shown · " : ""}Last update {lastOk ? fmtMeasured(lastOk, today, true) : "pending"}</p>
          <p className="shrink-0 text-[30px] font-black">ukstats.co.uk<span className="text-electric">/live/energy</span></p>
        </footer>
      </div>
    </div>
  );
}
