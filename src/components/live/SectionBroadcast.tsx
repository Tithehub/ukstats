import { countSponsorClick } from "@/components/sponsor/SponsorMeter";
import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ClientOnly, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { OrbitBackdrop } from "@/components/stream/OrbitBackdrop";
import { OrbitLowerThird, OrbitTicker } from "@/components/stream/OrbitScene";
import { OrbitSponsor, taggedSlide, type CornerSlide } from "@/components/stream/OrbitSponsor";
import { BroadcastControls } from "@/components/live/BroadcastControls";
import { BroadcastNav } from "@/components/live/BroadcastNav";
import { FigureDetail } from "@/components/live/FigureDetail";
import { getSponsorBannerBoard } from "@/lib/banner.functions";
import { COUNTRIES } from "@/lib/countries";
import { getUkStats } from "@/lib/uk-stats.functions";
import { ageLabel, dueLabel, fmtDate, type Metric, type StatsPayload } from "@/lib/uk-stats";
import { cardLineup, promoCards, sponsorTag } from "@/lib/live/broadcast-promos";
import { commercialSettingsQuery } from "@/lib/commercial-settings.functions";
import { sectionMetrics, type LiveSection } from "@/lib/live/sections";
import {
  broadcastValue,
  sectionTicker,
  stepHeld,
  viewIndex,
  type SectionView,
} from "@/lib/live/section-broadcast";
import { noSponsorPage } from "@/lib/partisan-pages";
import { regionFromPath, sponsorsForRegion } from "@/lib/sponsor-visibility";
import { FRAME, layoutFor, type FrameLayout, type ViewChoice } from "@/lib/v2-layout";

const OrbitGlobe = lazy(() => import("@/components/stream/OrbitGlobe"));

export const sectionBroadcastQuery = queryOptions<StatsPayload>({
  queryKey: ["uk-stats"],
  queryFn: () => getUkStats(),
  staleTime: 5 * 60_000,
  refetchInterval: 5 * 60_000,
  refetchIntervalInBackground: true,
});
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
const focus = "focus-visible:outline-4 focus-visible:outline-electric";

/** The globe is scenery: if it cannot start, the figures carry on over the plain studio background. */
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
const valueSize = (v: string) =>
  v.length > 22 ? "text-[40px]" : v.length > 13 ? "text-[54px]" : "text-[76px]";

/** Left rail: the figure on screen and the ones after it. On the viewing page each row selects its figure; on the clean output rows are plain text. */
function Rail({
  cards,
  active,
  live,
  onPick,
}: {
  cards: Metric[];
  active: number;
  live: boolean;
  onPick?: (i: number) => void;
}) {
  const rows = Array.from(
    { length: Math.min(5, cards.length) },
    (_, k) => (active + k) % cards.length,
  );
  return (
    <section data-fit className="orbit-glass relative shrink-0 overflow-hidden rounded-lg">
      <div className="flex items-center gap-3 px-5 pb-2 pt-4">
        <span className="h-6 w-1 bg-destructive" />
        <h2 className="text-[24px] font-black uppercase tracking-wide">Next up</h2>
        <span className="ml-auto font-mono text-[16px] text-night-muted">
          {cards.length ? `${active + 1} / ${cards.length}` : ""}
        </span>
      </div>
      <ol>
        {rows.map((i, k) => {
          const m = cards[i]!;
          const on = k === 0;
          const body = (
            <>
              {on ? (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-1 bg-destructive shadow-[0_0_18px_var(--destructive)]"
                />
              ) : null}
              <span
                aria-hidden
                className={`flex size-[48px] shrink-0 items-center justify-center rounded-md border font-mono text-[20px] font-bold ${on ? "border-destructive/70 bg-destructive/20 text-night-fg" : "border-night-fg/15 bg-electric/10 text-electric-soft"}`}
              >
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[19px] font-bold uppercase leading-tight">
                  {m.title}
                </span>
                <span
                  className={`block truncate font-mono text-[15px] ${on ? "font-bold uppercase tracking-widest text-destructive" : "text-night-muted"}`}
                >
                  {on ? (live ? "On screen" : "Your selection") : broadcastValue(m)}
                </span>
              </span>
            </>
          );
          const cls = `relative flex w-full items-center gap-4 border-t border-night-fg/10 px-5 py-2.5 text-left ${on ? "bg-destructive/10" : ""}`;
          return (
            <li key={m.id}>
              {onPick ? (
                <button
                  type="button"
                  onClick={() => onPick(i)}
                  aria-current={on ? "true" : undefined}
                  aria-label={`Show ${m.title}`}
                  className={`${cls} hover:bg-electric/10 ${focus}`}
                >
                  {body}
                </button>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Big card: one published figure with everything needed to check it. */
function Hero({
  metric,
  now,
  onOpen,
}: {
  metric: Metric | undefined;
  now: number;
  onOpen?: () => void;
}) {
  if (!metric)
    return (
      <section
        data-fit
        className="orbit-glass relative min-h-0 flex-1 overflow-hidden rounded-lg p-6"
      >
        <Accent />
        <p role="status" className="text-[30px] leading-snug">
          No published figures available. Nothing is shown in their place.
        </p>
      </section>
    );
  const v = broadcastValue(metric);
  return (
    <section
      key={metric.id}
      data-fit
      aria-label="Featured figure"
      className="orbit-glass relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg p-6 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-8 motion-safe:duration-700"
    >
      <Accent />
      <p className="truncate font-mono text-[16px] font-bold uppercase tracking-widest text-electric-soft">
        {metric.category} · published official figure
      </p>
      <div className="mt-2 h-px bg-night-fg/20">
        <div className="h-[3px] w-44 bg-destructive" />
      </div>
      <h2 className="mt-3 line-clamp-2 text-[32px] font-bold uppercase leading-[1.12]">
        {metric.title}
      </h2>
      <p
        data-testid="featured-value"
        className={`mt-2 break-words font-bold leading-[1.05] tabular-nums text-electric-soft ${valueSize(v)}`}
      >
        {v}
      </p>
      {metric.status === "ok" && metric.change ? (
        <p className="mt-2 truncate text-[22px] text-stream-yellow">{metric.change.label}</p>
      ) : null}
      {metric.sub ? (
        <p className="mt-2 line-clamp-2 text-[19px] leading-snug text-night-muted">{metric.sub}</p>
      ) : null}
      <div className="mt-auto border-t border-night-fg/15 pt-3 font-mono text-[16px] leading-snug text-night-muted">
        <p className="truncate font-bold text-night-fg">{metric.source}</p>
        <p className="truncate">Reference period: {metric.period ?? "Not published"}</p>
        <p className="truncate">
          {metric.asOf
            ? `Published ${fmtDate(metric.asOf)} · ${ageLabel(metric.asOf, now)}`
            : "Publication date not published"}
        </p>
        <p className="truncate">
          Next release {metric.nextDue ? fmtDate(metric.nextDue) : "not announced"} ·{" "}
          {dueLabel(metric.nextDue, now)}
        </p>
        {metric.heldSince ? (
          <p className="truncate text-stream-yellow">
            Last verified figure · publisher unavailable since {fmtDate(metric.heldSince)}
          </p>
        ) : null}
      </div>
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Explore ${metric.title}: source, explainer, history and sharing`}
          className={`absolute inset-0 z-10 rounded-lg ${focus}`}
        >
          <span className="absolute right-4 top-3 rounded bg-electric/20 px-2 py-0.5 font-mono text-[14px] font-bold uppercase tracking-wider text-night-fg">
            Explore ›
          </span>
        </button>
      ) : null}
    </section>
  );
}

function Mini({ metric, onPick }: { metric: Metric; onPick?: () => void }) {
  const body = (
    <>
      <span
        aria-hidden
        className={`absolute inset-x-0 top-0 h-[3px] ${metric.status === "ok" ? "bg-stream-yellow" : "bg-destructive"}`}
      />
      <span className="block truncate font-mono text-[13px] font-bold uppercase tracking-widest text-night-muted">
        {metric.title}
      </span>
      <span className="block truncate py-1 text-[28px] font-bold leading-tight tabular-nums">
        {broadcastValue(metric)}
      </span>
      <span className="block truncate font-mono text-[12px] text-night-muted">
        {metric.status === "ok"
          ? `${metric.period ?? fmtDate(metric.asOf)} · ${metric.source}`
          : metric.source}
      </span>
    </>
  );
  const cls = "orbit-glass relative block min-w-0 overflow-hidden rounded-xl px-4 py-3 text-left";
  return onPick ? (
    <button
      type="button"
      onClick={onPick}
      aria-label={`Show ${metric.title}`}
      className={`${cls} w-full hover:border-electric ${focus}`}
    >
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/**
 * One studio for every LIVE section, in the home and Energy broadcasts' Orbit style, built only from figures the register already publishes.
 * "clean" (the /broadcast output) has no buttons, links or overlays and always follows the shared clock.
 * "interactive" (the /watch page) adds navigation and one visitor's own viewing state, which never touches that clock.
 */
export function SectionBroadcast({
  section,
  payload,
  refreshFailed,
  mode = "clean",
  view,
}: {
  section: LiveSection;
  payload: StatsPayload;
  refreshFailed: boolean;
  mode?: "clean" | "interactive";
  view?: ViewChoice | undefined;
}) {
  const interactive = mode === "interactive";
  const cards = useMemo(() => sectionMetrics(section, payload.metrics), [section, payload]);
  const [now, setNow] = useState<number | null>(null);
  const [look, setLook] = useState<SectionView>({ mode: "live" });
  const [open, setOpen] = useState<string | null>(null);
  const [layout, setLayout] = useState<FrameLayout>("landscape");
  const [fit, setFit] = useState({ k: 0, x: 0, y: 0 });

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const resize = () => {
      const l = interactive ? layoutFor(innerWidth, innerHeight, view) : "landscape";
      const { w, h } = FRAME[l];
      const k = Math.min(innerWidth / w, innerHeight / h);
      setLayout(l);
      setFit({ k, x: (innerWidth - w * k) / 2, y: (innerHeight - h * k) / 2 });
    };
    tick();
    resize();
    const timer = setInterval(tick, 1000);
    window.addEventListener("resize", resize);
    return () => {
      clearInterval(timer);
      window.removeEventListener("resize", resize);
    };
  }, [interactive, view]);
  // Visitors who ask for reduced motion start on a held figure; the clean output always rotates.
  useEffect(() => {
    if (interactive && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      setLook(stepHeld({ mode: "live" }, Date.now(), cards.length, 0));
  }, [interactive, cards.length]);

  const stamp = now ?? Date.parse(payload.fetchedAt);
  const live = look.mode === "live";
  const active = viewIndex(look, stamp, cards.length);
  const hero = cards[active];
  const minis =
    cards.length > 1
      ? Array.from(
          { length: Math.min(4, cards.length - 1) },
          (_, k) => (active + 1 + k) % cards.length,
        )
      : [];

  const hold = useCallback((index: number) => setLook({ mode: "held", index }), []);
  const step = useCallback(
    (by: number) => setLook((v) => stepHeld(v, Date.now(), cards.length, by)),
    [cards.length],
  );
  const goLive = useCallback(() => setLook({ mode: "live" }), []);
  const explore = (m: Metric) => {
    hold(cards.indexOf(m));
    setOpen(m.id);
    window.__lovableEvents?.track?.("project.figure_opened", { section: section.id, metric: m.id });
  };

  // Keyboards, TV remotes and console pads: arrows step, space pauses or resumes, Escape returns to LIVE. Ignored while a panel or field has the keys.
  useEffect(() => {
    if (!interactive) return;
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("[role=dialog]") ||
        (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
      )
        return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === " " && (!t || !/^(BUTTON|A)$/.test(t.tagName))) {
        e.preventDefault();
        setLook((v) =>
          v.mode === "live" ? stepHeld(v, Date.now(), cards.length, 0) : { mode: "live" },
        );
      } else if (e.key === "Escape") goLive();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [interactive, step, goLive, cards.length]);

  // Sponsor card: the home broadcast's own list; paying sponsors keep their places, unpaid entries and UKStats promotions only fill what is unsold.
  const path = `/live/${section.id}`;
  const { data: sponsorRows } = useQuery({
    queryKey: ["stream-sponsors"],
    refetchInterval: 15 * 60_000,
    staleTime: 15 * 60_000,
    queryFn: async () => (await getSponsorBannerBoard({ data: { environment: "live" } })).sponsors,
  });
  // Which UKStats promotion cards an administrator has switched on; the default three until that answer arrives.
  const { data: settings } = useQuery(commercialSettingsQuery);
  const slides = useMemo<CornerSlide[]>(() => {
    const { sponsors, promos } = cardLineup(
      noSponsorPage(path) || section.noSponsors
        ? []
        : sponsorsForRegion(
            sponsorRows ?? [],
            regionFromPath(
              "/",
              COUNTRIES.map((c) => c.code),
            ),
          ),
      undefined,
      promoCards(section.id, settings?.promos),
    );
    return [
      ...sponsors.map((r) => taggedSlide(r, sponsorTag(r))),
      ...promos.map((p) => ({ ...p, img: null })),
    ];
  }, [sponsorRows, path, settings?.promos, section.id, section.noSponsors]);
  const slide = slides[Math.floor(stamp / 10_000) % slides.length];
  const onSponsor = interactive
    ? (r: CornerSlide) => {
        countSponsorClick(r.id, "section-broadcast");
        window.__lovableEvents?.track?.("project.sponsor_click", {
          place: "section-broadcast",
          label: r.tag,
          business: r.name,
        });
      }
    : undefined;

  const ticker = useMemo(
    () => sectionTicker(cards).map((text) => ({ text, official: false })),
    [cards],
  );
  const url = `https://ukstats.co.uk/live/${section.id}`;
  const { w: W, h: H } = FRAME[layout];
  const tall = layout === "portrait";

  const badge = (
    <div className="flex h-[62px] overflow-hidden border border-night-fg/20 shadow-lg">
      <span className="flex items-center bg-destructive px-5 text-[36px] font-black text-destructive-foreground">
        UKSTATS
      </span>
      {live ? (
        <span className="orbit-glass relative flex items-center gap-3 px-5 text-[36px] font-black">
          <span className="size-2 rounded-full bg-destructive motion-safe:animate-pulse" />
          LIVE
        </span>
      ) : (
        <span
          data-testid="paused-marker"
          className="relative flex flex-col justify-center bg-stream-yellow px-4 text-[19px] font-black uppercase leading-[1.1] text-night"
        >
          <span>Paused</span>
          <span>Your selection</span>
        </span>
      )}
    </div>
  );
  const clock = (
    <div className="text-right">
      <p className="font-mono text-[40px] font-semibold leading-none">
        {now === null ? "--:--:--" : CLOCK.format(now)}
      </p>
      <p className="mt-1 text-[20px] text-night-muted">{now === null ? "" : DAY.format(now)}</p>
    </div>
  );
  const rail = (
    <Rail cards={cards} active={active} live={live} {...(interactive ? { onPick: hold } : {})} />
  );
  const sponsor = (
    <div className="h-[300px] w-[400px] shrink-0">
      <OrbitSponsor rows={slides} ms={stamp} {...(onSponsor ? { onGo: onSponsor } : {})} />
    </div>
  );
  const heroCard = (
    <Hero
      metric={hero}
      now={stamp}
      {...(interactive && hero ? { onOpen: () => explore(hero) } : {})}
    />
  );
  const miniGrid = minis.length ? (
    <section data-fit className="flex shrink-0 flex-col gap-2">
      <p className="px-1 font-mono text-[14px] font-bold uppercase tracking-widest text-electric-soft">
        More in {section.name} · official sources
      </p>
      <div className="grid grid-cols-2 gap-3">
        {minis.map((i) => {
          const m = cards[i]!;
          return <Mini key={m.id} metric={m} {...(interactive ? { onPick: () => hold(i) } : {})} />;
        })}
      </div>
    </section>
  ) : null;
  const explorer = (
    <section
      data-fit
      className="orbit-glass relative flex shrink-0 items-center gap-4 overflow-hidden rounded-lg px-5 py-3"
    >
      <div className="shrink-0 rounded bg-[#ffffff] p-1.5">
        <QRCodeSVG
          value={url}
          size={96}
          level="M"
          bgColor="#ffffff"
          fgColor="#000000"
          aria-label={`QR code to ukstats.co.uk/live/${section.id}`}
        />
      </div>
      <div className="min-w-0">
        <p className="text-[18px] font-black uppercase leading-tight">
          Scan for sources and full explanations
        </p>
        {interactive ? (
          <Link
            to="/live/$section"
            params={{ section: section.id }}
            className={`mt-1 block break-all font-mono text-[15px] text-electric-soft underline ${focus}`}
          >
            ukstats.co.uk/live/{section.id}
          </Link>
        ) : (
          <p className="mt-1 break-all font-mono text-[15px] text-electric-soft">
            ukstats.co.uk/live/{section.id}
          </p>
        )}
      </div>
    </section>
  );
  const kind = (
    <p
      data-fit
      className="orbit-glass relative rounded-lg px-5 py-3 text-[17px] leading-snug text-night-muted"
    >
      {refreshFailed ? "Refresh unavailable — showing the last loaded snapshot. " : ""}
      {section.kind} LIVE describes this continuous presentation; figures keep their publisher's
      dates. Snapshot {fmtDate(payload.fetchedAt)}.
    </p>
  );
  const tickerBar = (
    <div className="absolute inset-x-0 bottom-0 z-40 h-[80px]">
      <OrbitTicker
        items={ticker}
        clock={now === null ? "" : HHMM.format(now)}
        label={`${section.name} live`}
        plain
      />
    </div>
  );

  // Where the viewing controls sit: in the empty band under the frame when there is one, otherwise over the globe above the lower third.
  const controlsBottom =
    fit.y >= 60 ? Math.max(6, fit.y - 56) : tall ? fit.y + 92 * fit.k : fit.y + 296 * fit.k;

  return (
    <main
      id="main-content"
      aria-label={`${section.name} broadcast`}
      className="theme-dark dark fixed inset-0 z-50 overflow-clip bg-night"
    >
      <div
        data-testid="section-frame"
        data-frame
        data-variant="orbit"
        data-layout={layout}
        data-mode={mode}
        className="absolute origin-top-left overflow-clip bg-night font-sans text-night-fg"
        style={{ width: W, height: H, transform: `scale(${fit.k})`, left: fit.x, top: fit.y }}
      >
        {tall ? null : (
          <div className="absolute left-[470px] top-[-150px] h-[1260px] w-[1510px]">
            <Scenery>
              <ClientOnly>
                <Suspense fallback={null}>
                  <OrbitGlobe country="united kingdom" />
                </Suspense>
              </ClientOnly>
            </Scenery>
          </div>
        )}
        <OrbitBackdrop />
        <div className="orbit-scrim pointer-events-none absolute inset-0 z-[12]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[12] bg-night/25" />
        {tall ? (
          <>
            <div className="absolute left-[40px] top-[60px] z-40">{badge}</div>
            <div className="absolute right-[40px] top-[56px] z-40">{clock}</div>
            <h1 className="absolute left-[40px] right-[40px] top-[146px] z-40 truncate text-[34px] font-bold uppercase tracking-wide">
              {section.name} · official figures
            </h1>
            <div className="absolute inset-x-[40px] top-[210px] z-30 flex h-[520px] flex-col">
              {heroCard}
            </div>
            <div className="absolute inset-x-[40px] top-[750px] z-30">{miniGrid}</div>
            <div className="absolute left-[40px] top-[1040px] z-20 w-[580px]">{rail}</div>
            <div className="absolute right-[40px] top-[1040px] z-20 flex w-[400px] flex-col gap-4">
              {sponsor}
              {explorer}
            </div>
            <div className="absolute inset-x-[40px] top-[1550px] z-20">{kind}</div>
          </>
        ) : (
          <>
            <div className="absolute left-[54px] top-[44px] z-40">{badge}</div>
            <h1 className="absolute left-[478px] top-[56px] z-40 text-[30px] font-bold uppercase tracking-wide">
              {section.name} · official figures
            </h1>
            <div className="absolute right-[54px] top-[40px] z-40">{clock}</div>
            <div className="absolute bottom-[96px] left-[54px] top-[130px] z-20 flex w-[400px] flex-col gap-4">
              {rail}
              {sponsor}
            </div>
            <div className="absolute bottom-[96px] right-[54px] top-[130px] z-30 flex w-[574px] flex-col gap-4">
              {heroCard}
              {miniGrid}
              {explorer}
            </div>
            <div className="absolute bottom-[184px] left-[478px] z-20 w-[790px]">{kind}</div>
            <div className="absolute bottom-[96px] left-[478px] z-40">
              <OrbitLowerThird tag={section.name} />
            </div>
          </>
        )}
        {tickerBar}
      </div>
      {interactive ? (
        <>
          <BroadcastNav current={section.id} explore={{ section: section.id }}>
            <section aria-label="Viewing" className="mb-2 border-b border-night-line/50 px-2 pb-3">
              <h3 className="py-2 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-night-fg">
                Viewing · {section.name} LIVE
              </h3>
              <p className="text-[13px] leading-snug text-night-muted">
                {live
                  ? "Following the live rotation."
                  : "Paused on your own selection. Other viewers are not affected."}
              </p>
              <div
                role="group"
                aria-label="Broadcast shape"
                className="mt-2 flex flex-wrap gap-1.5"
              >
                {(
                  [
                    ["Automatic", undefined],
                    ["Wide", "wide"],
                    ["Upright", "upright"],
                  ] as const
                ).map(([label, v]) => (
                  <Link
                    key={label}
                    to="/live/$section/watch"
                    params={{ section: section.id }}
                    search={v ? { view: v } : {}}
                    replace
                    aria-current={view === v ? "true" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-lg border px-3 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-electric ${view === v ? "border-electric bg-electric text-night" : "border-night-line text-night-fg hover:bg-night-panel"}`}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </section>
          </BroadcastNav>
          <BroadcastControls
            section={section.id}
            index={active}
            count={cards.length}
            live={live}
            layout={layout}
            bottom={controlsBottom}
            onPrev={() => step(-1)}
            onNext={() => step(1)}
            onPause={() => step(0)}
            onLive={goLive}
          />
          <FigureDetail
            metric={cards.find((m) => m.id === open) ?? null}
            related={cards.filter((m) => m.id !== open).slice(0, 4)}
            now={stamp}
            onClose={() => setOpen(null)}
            onPick={explore}
          />
        </>
      ) : null}
    </main>
  );
}
