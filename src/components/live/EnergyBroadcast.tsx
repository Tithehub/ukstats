import { sponsorTag } from "@/lib/live/broadcast-promos";
import { Component, Suspense, lazy, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClientOnly } from "@tanstack/react-router";
import { Activity, Factory, Gauge, Leaf, PoundSterling, Zap, type LucideIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { OrbitBackdrop } from "@/components/stream/OrbitBackdrop";
import { OrbitLowerThird, OrbitTicker } from "@/components/stream/OrbitScene";
import { getSponsorBannerBoard } from "@/lib/banner.functions";
import { COUNTRIES } from "@/lib/countries";
import { regionFromPath, sponsorsForRegion } from "@/lib/sponsor-visibility";
import {
  broadcastReadings,
  featuredIndex,
  tickerItems,
  type BroadcastReading,
} from "@/lib/live/energy/broadcast-rotation";
import { energyHistoryQuery, energyNowQuery } from "@/lib/live/energy/energy.functions";
import { energySources } from "@/lib/live/energy/sources";
import { fmtMeasured, sourceStatus, type LiveSourceInfo } from "@/lib/live/source";
import { MixBar } from "./EnergyMix";
import { LiveChart } from "./LiveChart";
import { FreshnessBadge } from "./live-ui";
import { FUEL_BG, gw, gw1, mwText, pct } from "./energy-view";

const OrbitGlobe = lazy(() => import("@/components/stream/OrbitGlobe"));

const W = 1920,
  H = 1080;
const CLOCK = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "Europe/London",
  hour12: false,
  timeZoneName: "short",
});
const HHMM = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
  hour12: false,
});
const DAY = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/London",
});
const ICON: Record<BroadcastReading["key"], LucideIcon> = {
  demand: Zap,
  frequency: Activity,
  renewable: Leaf,
  carbon: Factory,
  price: PoundSterling,
};

/** The globe is scenery: if it cannot start, the readings carry on over the plain studio background. */
class Scenery extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

const Accent = () => <span aria-hidden className="orbit-accent absolute inset-x-0 top-0 h-[3px]" />;

/** Left rail: every reading, with the featured one marked. */
function Rail({ readings, active }: { readings: BroadcastReading[]; active: number }) {
  return (
    <section data-fit className="orbit-glass relative shrink-0 overflow-hidden rounded-lg">
      <div className="flex items-center gap-3 px-5 pb-2 pt-4">
        <span className="h-6 w-1 bg-destructive" />
        <span className="text-[24px] font-black uppercase tracking-wide">On screen</span>
      </div>
      <ol>
        {readings.map((r, i) => {
          const Icon = ICON[r.key];
          const on = i === active;
          return (
            <li
              key={r.key}
              className={`relative flex items-center gap-4 border-t border-night-fg/10 px-5 py-2.5 transition-colors duration-500 ${on ? "bg-destructive/10" : ""}`}
            >
              {on ? (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-1 bg-destructive shadow-[0_0_18px_var(--destructive)]"
                />
              ) : null}
              <span
                aria-hidden
                className={`flex size-[52px] shrink-0 items-center justify-center rounded-md border ${on ? "border-destructive/70 bg-destructive/20 text-night-fg" : "border-night-fg/15 bg-electric/10 text-electric-soft"}`}
              >
                <Icon className="size-7" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[20px] font-bold uppercase leading-tight">
                  {r.label}
                </span>
                <span
                  className={`block truncate font-mono text-[15px] ${on ? "font-bold uppercase tracking-widest text-destructive" : "text-night-muted"}`}
                >
                  {on
                    ? "Featured now"
                    : r.value === null
                      ? "No verified reading"
                      : "Shown below right"}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Big card on the right: one reading at a time, always with status, time and publisher. */
function Hero({
  r,
  source,
  now,
  today,
}: {
  r: BroadcastReading;
  source: LiveSourceInfo;
  now: number;
  today: string;
}) {
  const status = r.value === null ? "unavailable" : sourceStatus(source, r.at, now, r.estimated);
  return (
    <section
      key={r.key}
      data-fit
      className="orbit-glass relative shrink-0 overflow-hidden rounded-lg p-6 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-8 motion-safe:duration-700"
    >
      <Accent />
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orbit-shine absolute inset-0 motion-safe:animate-[orbit-shine_6s_ease-in-out_infinite]" />
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="min-w-0 truncate text-[22px] font-bold uppercase leading-tight">
          Great Britain · electricity
        </span>
        <FreshnessBadge status={status} big />
      </div>
      <div className="mt-3 h-px bg-night-fg/20">
        <div className="h-[3px] w-44 bg-destructive" />
      </div>
      <p className="mt-4 truncate text-[40px] font-bold uppercase leading-[1.1]">{r.label}</p>
      <p className="mt-2 whitespace-nowrap font-bold leading-none tabular-nums text-electric-soft">
        <span className="text-[92px]">{r.value ?? "—"}</span>
        {r.value !== null ? (
          <span className="ml-3 text-[34px] font-semibold text-night-muted">{r.unit}</span>
        ) : null}
      </p>
      <p className="mt-4 border-t border-night-fg/15 pt-3 font-mono text-[17px] leading-snug text-night-muted">
        <span className="block truncate">
          {r.value === null
            ? "No verified reading"
            : `Measured ${fmtMeasured(r.at, today)} · ${source.publisher}`}
        </span>
        <span className="block truncate">{r.note}</span>
      </p>
    </section>
  );
}

function Mini({
  r,
  source,
  now,
  today,
}: {
  r: BroadcastReading;
  source: LiveSourceInfo;
  now: number;
  today: string;
}) {
  const status = r.value === null ? "unavailable" : sourceStatus(source, r.at, now, r.estimated);
  return (
    <div className="orbit-glass relative min-w-0 overflow-hidden rounded-xl px-4 py-3">
      <span
        aria-hidden
        className={`absolute inset-x-0 top-0 h-[3px] ${status === "live" || status === "estimated" ? "bg-stream-yellow" : "bg-destructive"}`}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[13px] font-bold uppercase tracking-widest text-night-muted">
          {r.label}
        </span>
        <FreshnessBadge status={status} />
      </div>
      <div className="truncate py-1 text-[34px] font-bold leading-tight tabular-nums">
        {r.value ?? "—"}
        {r.value !== null ? (
          <span className="ml-1.5 text-[17px] font-semibold text-night-muted">{r.unit}</span>
        ) : null}
      </div>
      <div className="truncate font-mono text-[12px] text-night-muted">
        {r.value === null
          ? "No verified reading"
          : `${fmtMeasured(r.at, today)} · ${source.publisher}`}
      </div>
    </div>
  );
}

/** Fixed 1920×1080 canvas in the stats broadcast's studio style, without a presenter. Runs unattended and never reloads the page. */
export function EnergyBroadcast() {
  const q = useQuery(energyNowQuery());
  const hist = useQuery(energyHistoryQuery("24h"));
  const { data: sponsorRows } = useQuery({
    queryKey: ["stream-sponsors"],
    refetchInterval: 15 * 60_000,
    staleTime: 15 * 60_000,
    queryFn: async () => (await getSponsorBannerBoard({ data: { environment: "live" } })).sponsors,
  });
  const sponsors = useMemo(
    () =>
      sponsorsForRegion(
        sponsorRows ?? [],
        regionFromPath(
          "/",
          COUNTRIES.map((c) => c.code),
        ),
      ),
    [sponsorRows],
  );

  const [fit, setFit] = useState({ k: 1, x: 0, y: 0 });
  useEffect(() => {
    const f = () => {
      const k = Math.min(innerWidth / W, innerHeight / H);
      setFit({ k, x: (innerWidth - W * k) / 2, y: (innerHeight - H * k) / 2 });
    };
    f();
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    setClock(Date.now());
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const s = q.data;
  const now = clock ?? (s ? Date.parse(s.generatedAt) : 0);
  const today = s?.today ?? "";
  const src = energySources(
    s ? Number(s.today.slice(0, 4)) : new Date(now || Date.now()).getUTCFullYear(),
  );
  const m = s?.mix ?? null;
  const readings = useMemo(() => broadcastReadings(s), [s]);
  const active = featuredIndex(now, readings.length);
  const hero = readings[active]!;
  const sponsor = sponsors.length ? sponsors[Math.floor(now / 20_000) % sponsors.length] : null;
  const lastOk = s
    ? (Object.values(s.health)
        .map((h) => h.fetchedAt)
        .filter((v): v is string => !!v)
        .sort()
        .pop() ?? null)
    : null;
  const trouble = q.isError || (s ? Object.values(s.health).some((h) => h.failed) : false);
  const ticker = useMemo(
    () =>
      tickerItems(readings, src, today, { trouble, lastOk }).map((text) => ({
        text,
        official: false,
      })),
    [readings, src, today, trouble, lastOk],
  );

  return (
    <div className="theme-dark dark fixed inset-0 z-50 overflow-hidden bg-night">
      <div
        data-frame
        data-variant="orbit"
        className="absolute left-0 top-0 origin-top-left overflow-hidden bg-night font-sans text-night-fg"
        style={{ width: W, height: H, transform: `scale(${fit.k})`, left: fit.x, top: fit.y }}
      >
        {/* Scenery only: the same newsroom globe and orbit rings as the stats broadcast, held on Great Britain. */}
        <div className="absolute left-[470px] top-[-150px] h-[1260px] w-[1510px]">
          <Scenery>
            <ClientOnly>
              <Suspense fallback={null}>
                <OrbitGlobe country="united kingdom" />
              </Suspense>
            </ClientOnly>
          </Scenery>
        </div>
        <OrbitBackdrop />
        <div className="orbit-scrim pointer-events-none absolute inset-0 z-[12]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[12] bg-night/25" />

        <div className="absolute left-[54px] top-[44px] z-40 flex h-[62px] overflow-hidden border border-night-fg/20 shadow-lg">
          <span className="flex items-center bg-destructive px-5 text-[36px] font-black text-destructive-foreground">
            UKSTATS
          </span>
          <span className="orbit-glass relative flex items-center gap-3 px-5 text-[36px] font-black">
            <span className="size-2 rounded-full bg-destructive motion-safe:animate-pulse" />
            LIVE
          </span>
        </div>
        <p className="absolute left-[478px] top-[52px] z-40 flex items-center gap-3 text-[30px] font-bold uppercase tracking-wide">
          <Gauge aria-hidden className="size-8 text-stream-yellow" />
          Energy · Great Britain's electricity
        </p>
        <div className="absolute right-[54px] top-[40px] z-40 text-right">
          <p className="font-mono text-[40px] font-semibold leading-none">
            {clock ? CLOCK.format(clock) : "--:--:--"}
          </p>
          <p className="mt-1 text-[20px] text-night-muted">{clock ? DAY.format(clock) : ""}</p>
        </div>

        {/* Left: what is on screen, then the sponsor in a column of its own, away from the figures. */}
        <div className="absolute bottom-[96px] left-[54px] top-[130px] z-20 flex w-[400px] flex-col gap-4">
          <Rail readings={readings} active={active} />
          <section
            data-fit
            {...(sponsor
              ? {
                  "data-sponsor-id": sponsor.id,
                  "data-sponsor-name": sponsor.name,
                  "data-sponsor-tag": sponsorTag(sponsor),
                }
              : {})}
            className="orbit-glass relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg px-5 py-4"
          >
            <Accent />
            <p className="inline-flex w-fit rounded bg-sponsor-tag px-2 py-0.5 font-mono text-[14px] font-semibold uppercase tracking-wider text-sponsor-tag-foreground">
              {sponsor ? sponsorTag(sponsor) : "Sponsor this broadcast"}
            </p>
            {sponsor ? (
              <>
                <p className="mt-2 line-clamp-2 text-[28px] font-black uppercase leading-[1.08]">
                  {sponsor.name}
                </p>
                {sponsor.tagline ? (
                  <p className="mt-1 line-clamp-2 text-[18px] leading-snug text-night-muted">
                    {sponsor.tagline}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="mt-2 text-[22px] leading-snug text-night-muted">
                ukstats.co.uk/advertise
              </p>
            )}
            <div className="mt-auto flex items-center gap-4 border-t border-night-fg/20 pt-3">
              <div className="shrink-0 rounded bg-[#ffffff] p-1.5">
                <QRCodeSVG
                  value="https://ukstats.co.uk/live/energy"
                  size={112}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#000000"
                  aria-label="QR code to ukstats.co.uk/live/energy"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[17px] font-black uppercase leading-tight">
                  Scan for the
                  <br />
                  live dashboard
                </p>
                <p className="mt-1 break-all font-mono text-[13px] text-electric-soft">
                  ukstats.co.uk/live/energy
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Centre, where the presenter stands on the stats broadcast: the mix and the day's demand. */}
        <div className="absolute bottom-[184px] left-[478px] top-[130px] z-20 flex w-[790px] flex-col gap-4">
          <section
            data-fit
            className="orbit-glass relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg px-6 py-4"
          >
            <Accent />
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-[28px] font-bold uppercase">Generation mix</h2>
              <p className="truncate font-mono text-[18px] text-night-muted">
                {m
                  ? `${gw1(m.transmissionMw + (m.solarMw ?? 0))} GW generating · ${fmtMeasured(m.at, today)} · Elexon`
                  : "No verified reading"}
              </p>
            </div>
            {m ? (
              <>
                <div className="mt-3">
                  <MixBar mix={m} tall />
                </div>
                <ul className="mt-2 flex min-h-0 flex-1 flex-col justify-around">
                  {m.items
                    .filter((i) => i.mw > 0)
                    .slice(0, 9)
                    .map((i) => (
                      <li
                        key={i.key}
                        className="grid grid-cols-[auto_minmax(0,1fr)_150px_120px] items-center gap-4 text-[24px] leading-none"
                      >
                        <span
                          aria-hidden="true"
                          className={`size-5 rounded-sm ${FUEL_BG[i.key] ?? "bg-fuel-other"}`}
                        />
                        <span className="truncate">
                          {i.label}
                          {i.estimated ? (
                            <span className="ml-2 font-mono text-[14px] uppercase text-electric-soft">
                              est.
                            </span>
                          ) : null}
                        </span>
                        <span className="text-right font-mono tabular-nums text-night-muted">
                          {gw1(i.mw)} GW
                        </span>
                        <span className="text-right font-mono font-semibold tabular-nums">
                          {pct(i.share)}%
                        </span>
                      </li>
                    ))}
                </ul>
              </>
            ) : null}
          </section>
          <section
            data-fit
            className="orbit-glass relative h-[282px] shrink-0 overflow-hidden rounded-lg px-6 py-3"
          >
            <h2 className="text-[24px] font-bold uppercase">
              Demand, last 24 hours{" "}
              <span className="font-mono text-[16px] font-normal normal-case text-night-muted">
                · GW · Elexon
              </span>
            </h2>
            <div className="mt-1 [&_figcaption]:hidden [&_text]:text-[15px]">
              {hist.data ? (
                <LiveChart
                  points={hist.data.points}
                  stepMs={hist.data.stepMs}
                  today={today}
                  label="National electricity demand, last 24 hours"
                  height={205}
                  stroke={3}
                />
              ) : null}
            </div>
          </section>
        </div>

        {/* Right: the featured reading, the rest always on screen, then the interconnectors. */}
        <div className="absolute bottom-[96px] right-[54px] top-[130px] z-30 flex w-[574px] flex-col gap-4">
          <Hero r={hero} source={src[hero.source]} now={now} today={today} />
          <section data-fit className="flex shrink-0 flex-col gap-2">
            <p className="px-1 font-mono text-[14px] font-bold uppercase tracking-widest text-electric-soft">
              Key readings · official sources
            </p>
            <div className="grid grid-cols-2 gap-3">
              {readings
                .filter((_, i) => i !== active)
                .map((r) => (
                  <Mini key={r.key} r={r} source={src[r.source]} now={now} today={today} />
                ))}
            </div>
          </section>
          <section
            data-fit
            className="orbit-glass relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg px-5 py-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="shrink-0 text-[22px] font-bold uppercase">Imports &amp; exports</h2>
              <p className="shrink-0 font-mono text-[15px] text-night-muted">
                {m ? `${fmtMeasured(m.at, today)} · Elexon` : "No verified reading"}
              </p>
            </div>
            {m ? (
              <p className="font-mono text-[15px] text-night-muted">
                Net {m.netImportsMw < 0 ? "export" : "import"} {gw(Math.abs(m.netImportsMw))} GW
              </p>
            ) : null}
            <ul className="mt-1 grid min-h-0 flex-1 grid-flow-col grid-cols-2 grid-rows-5 items-center gap-x-6">
              {(m?.flows ?? []).slice(0, 10).map((f) => (
                <li
                  key={f.code}
                  className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-2 text-[19px] leading-none"
                >
                  <span className="truncate">{f.name}</span>
                  <span
                    className={`font-mono text-[13px] uppercase ${f.mw > 0 ? "text-fresh" : f.mw < 0 ? "text-electric-soft" : "text-night-muted"}`}
                  >
                    {f.mw > 0 ? "Import" : f.mw < 0 ? "Export" : "No flow"}
                  </span>
                  <span className="whitespace-nowrap text-right font-mono tabular-nums">
                    {mwText(Math.abs(f.mw))} MW
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="absolute bottom-[96px] left-[478px] z-40">
          <OrbitLowerThird tag="Energy" />
        </div>
        <div className="absolute inset-x-0 bottom-0 z-40 h-[80px]">
          <OrbitTicker
            items={ticker}
            clock={clock ? HHMM.format(clock) : ""}
            label="Energy live"
            plain
          />
        </div>
      </div>
    </div>
  );
}
