import { useEffect, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { queryOptions } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { OrbitBackdrop } from '@/components/stream/OrbitBackdrop';
import { getUkStats } from '@/lib/uk-stats.functions';
import { ageLabel, dueLabel, fmtDate, type Metric, type StatsPayload } from '@/lib/uk-stats';
import { sectionMetrics, type LiveSection } from '@/lib/live/sections';
import { broadcastValue, sectionSlot } from '@/lib/live/section-broadcast';

export const sectionBroadcastQuery = queryOptions<StatsPayload>({ queryKey: ['uk-stats'], queryFn: () => getUkStats(), staleTime: 5 * 60_000, refetchInterval: 5 * 60_000, refetchIntervalInBackground: true });
const CLOCK = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/London', hour12: false });
const panel = 'orbit-glass rounded-lg border border-night-fg/15';

function Provenance({ metric, now }: { metric: Metric; now: number }) {
  return <div className="mt-6 border-t border-night-fg/20 pt-5 text-[23px] leading-relaxed text-night-muted">
    <p className="font-bold text-electric-soft">{metric.source}</p>
    <p>Reference period: <span className="text-night-fg">{metric.period ?? 'Not published'}</span></p>
    <p>Published: {fmtDate(metric.asOf)} · {ageLabel(metric.asOf, now)}</p>
    <p>Next release: {metric.nextDue ? fmtDate(metric.nextDue) : 'Not announced'} · {dueLabel(metric.nextDue, now)}</p>
    <p>{metric.cadence}</p>
    {metric.heldSince ? <p className="text-stream-yellow">Last verified figure · publisher unavailable since {fmtDate(metric.heldSince)}</p> : null}
    <a href={metric.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all text-[18px] underline">Official source ↗</a>
  </div>;
}

/** A separate studio for existing published cards; never changes BroadcastView, voice or its timetable. */
export function SectionBroadcast({ section, payload, refreshFailed }: { section: LiveSection; payload: StatsPayload; refreshFailed: boolean }) {
  const cards = useMemo(() => sectionMetrics(section, payload.metrics), [section, payload]);
  const [now, setNow] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(0);
  const [fit, setFit] = useState({ k: 0, x: 0, y: 0 });
  useEffect(() => {
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const tick = () => setNow(Date.now());
    const resize = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); setFit({ k, x: (innerWidth - 1920 * k) / 2, y: (innerHeight - 1080 * k) / 2 }); };
    tick(); resize();
    const timer = setInterval(tick, 1000); window.addEventListener('resize', resize);
    return () => { clearInterval(timer); window.removeEventListener('resize', resize); };
  }, []);
  const timestamp = now ?? Date.parse(payload.fetchedAt);
  const active = playing && now !== null ? sectionSlot(timestamp, cards.length) : held % Math.max(1, cards.length);
  const hero = cards[active];
  const next = cards[(active + 1) % Math.max(1, cards.length)];
  const rail = cards.slice(Math.floor(active / 6) * 6, Math.floor(active / 6) * 6 + 6);
  const url = `https://ukstats.co.uk/live/${section.id}`;
  const pause = () => { setHeld(active); setPlaying(false); };
  return <main id="main-content" aria-label={`${section.name} broadcast`} className="theme-dark dark fixed inset-0 z-50 overflow-hidden bg-night">
    <div data-testid="section-frame" data-frame data-variant="orbit" className="absolute origin-top-left overflow-hidden bg-night font-sans text-night-fg" style={{ width: 1920, height: 1080, transform: `scale(${fit.k})`, left: fit.x, top: fit.y }}>
      <OrbitBackdrop />
      <div className="orbit-scrim pointer-events-none absolute inset-0 z-[12]" />
      <header className="absolute inset-x-[54px] top-[40px] z-20 flex items-center justify-between">
        <div className="flex items-center gap-6"><span className="bg-destructive px-5 py-2 text-[36px] font-black text-destructive-foreground">UKSTATS</span><h1 className="text-[36px] font-black uppercase">{section.name} LIVE</h1></div>
        <div className="text-right"><p className="font-mono text-[36px]">{now === null ? '--:--:--' : CLOCK.format(now)}</p><p className="text-[20px] text-night-muted">London · continuous broadcast</p></div>
      </header>
      <aside className="absolute left-[54px] top-[142px] bottom-[174px] z-20 flex w-[440px] flex-col gap-4">
        <section className={`${panel} min-h-0 flex-1 overflow-hidden px-5 py-4`}><h2 className="text-[25px] font-bold uppercase">On screen · {active + (hero ? 1 : 0)}/{cards.length}</h2>
          <ol className="mt-3 space-y-2">{rail.map(m => <li key={m.id}><button onClick={() => { setHeld(cards.indexOf(m)); setPlaying(false); }} aria-current={m.id === hero?.id ? 'true' : undefined} className={`w-full rounded border px-4 py-2 text-left ${m.id === hero?.id ? 'border-destructive bg-destructive/15' : 'border-night-fg/10'}`}><span className="line-clamp-2 text-[22px] font-bold leading-tight">{m.title}</span><span className="mt-1 block font-mono text-[21px] text-electric-soft">{broadcastValue(m)}</span></button></li>)}</ol>
        </section>
        <section className={`${panel} shrink-0 px-5 py-3`}><h2 className="text-[22px] font-bold uppercase">Next up</h2><p className="mt-2 text-[24px]">{next?.title ?? 'Awaiting official figures'}</p><p className="mt-2 text-[19px] text-night-muted">{playing ? 'Cards rotate every 12 seconds' : 'Rotation paused'}</p></section>
      </aside>
      <section aria-label="Featured figure" className={`${panel} absolute left-[518px] top-[142px] bottom-[174px] z-20 w-[910px] overflow-hidden border-t-4 border-t-destructive px-8 py-7`}>
        <p className="font-mono text-[20px] uppercase tracking-widest text-electric-soft">Published official figure</p>
        {hero ? <><h2 className="mt-5 text-[44px] font-black leading-tight">{hero.title}</h2><p data-testid="featured-value" className="mt-5 break-words font-mono text-[64px] font-semibold leading-tight">{broadcastValue(hero)}</p>
          {hero.status === 'ok' && hero.change ? <p className="mt-4 text-[26px] text-stream-yellow">{hero.change.label}</p> : null}
          {hero.sub ? <p className="mt-4 text-[25px] leading-snug text-night-muted">{hero.sub}</p> : null}
          <Provenance metric={hero} now={timestamp} />
          {hero.note ? <p className="mt-3 line-clamp-3 text-[21px] leading-snug text-night-muted">{hero.note}</p> : null}
        </> : <p role="status" className="mt-10 text-[36px]">No published figures available. Nothing is shown in their place.</p>}
      </section>
      <aside className="absolute right-[54px] top-[142px] bottom-[174px] z-20 flex w-[414px] flex-col gap-4">
        <section className={`${panel} px-6 py-6`}><h2 className="text-[25px] font-bold uppercase">Know the source</h2><p className="mt-4 text-[23px] leading-relaxed text-night-muted">{section.kind}</p><p className="mt-4 text-[21px] text-electric-soft">LIVE describes this continuous presentation. Figures retain their publisher's dates.</p></section>
        <section className={`${panel} min-h-0 flex-1 overflow-hidden px-6 py-4`}><h2 className="text-[25px] font-bold uppercase">Explore this section</h2><div className="mt-3 w-fit rounded bg-background p-3"><QRCodeSVG value={url} size={120} aria-label={`QR code for ${section.name}`} /></div><Link to="/live/$section" params={{ section: section.id }} className="mt-3 block break-all text-[21px] font-bold text-electric-soft underline">ukstats.co.uk/live/{section.id}</Link><p className="mt-2 text-[20px] text-night-muted">Sources, related pages and full explanations.</p></section>
      </aside>
      <footer className="absolute inset-x-[54px] bottom-[34px] z-20">
        <div className="flex items-center justify-between gap-4 border-b border-night-fg/20 pb-4 text-[22px]"><p className="text-night-muted">{refreshFailed ? 'Refresh unavailable — showing the last loaded snapshot' : 'Official figures · no estimates or interpolation'} · Snapshot {fmtDate(payload.fetchedAt)}</p><div className="flex gap-3"><button className="rounded border border-night-fg/30 px-5 py-2" onClick={() => { if (playing) pause(); else setPlaying(true); }}>{playing ? 'Pause rotation' : 'Play rotation'}</button><button className="rounded border border-night-fg/30 px-5 py-2" onClick={() => { setHeld((active + 1) % Math.max(1, cards.length)); setPlaying(false); }}>Next figure</button></div></div>
        <p className="mt-3 truncate text-[22px] font-bold uppercase">{section.name} · {section.summary}</p>
      </footer>
    </div>
  </main>;
}
