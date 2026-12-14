import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Briefcase,
  Building2,
  CloudSun,
  Globe2,
  HeartPulse,
  Home,
  Landmark,
  LayoutDashboard,
  Leaf,
  Map,
  Maximize,
  Minimize,
  Radio,
  TrainFront,
  TrendingUp,
  Tv,
  Users,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { V2Menu } from "@/components/v2/V2Menu";
import { useFullscreen, useIdleFade } from "@/components/v2/view-hooks";
import { LIVE_CHANNELS, type ChannelIcon, type LiveChannel } from "@/lib/live/channels";

const ICONS: Record<ChannelIcon, LucideIcon> = {
  main: Radio,
  energy: Zap,
  economy: TrendingUp,
  population: Users,
  property: Building2,
  weather: CloudSun,
  transport: TrainFront,
  employment: Briefcase,
  healthcare: HeartPulse,
  environment: Leaf,
  government: Landmark,
  europe: Map,
  world: Globe2,
};
const round =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-night-line/70 bg-night/70 text-night-fg backdrop-blur-md hover:bg-night-panel focus-visible:outline-2 focus-visible:outline-electric min-[1800px]:size-12";
const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric";
export const LIVE_LINKS_ID = "live-links";

function ChannelLink({
  c,
  className,
  onGo,
  children,
}: {
  c: LiveChannel;
  className?: string;
  onGo?: () => void;
  children?: React.ReactNode;
}) {
  const p = { className, onClick: onGo, children: children ?? c.name };
  if (c.to === "/live/$section/watch" && c.section)
    return <Link to="/live/$section/watch" params={{ section: c.section }} {...p} />;
  if (c.to === "/live/energy/watch") return <Link to="/live/energy/watch" {...p} />;
  if (c.to === "/globe")
    return <Link to="/globe" search={{ ind: "none", official: true, acled: true, c: "" }} {...p} />;
  return <Link to="/" {...p} />;
}

/** Shared channel switcher: a compact overlay on wide screens, a slide-up sheet on phones. Only existing broadcasts can be chosen. */
export function LiveSelector({ current, className }: { current: string; className: string }) {
  const [open, setOpen] = useState(false);
  const pick = (c: LiveChannel) => () => {
    window.__lovableEvents?.track?.("project.live_channel_selected", {
      channel: c.id,
      from: current,
    });
    setOpen(false);
  };
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label="LIVE sections" className={className}>
          <Tv aria-hidden="true" className="size-5" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          data-live-selector
          className="fixed inset-x-0 bottom-0 z-50 max-h-[86dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-night-line bg-night/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-night-fg shadow-2xl backdrop-blur-md duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom motion-reduce:animate-none md:inset-x-auto md:bottom-auto md:left-1/2 md:top-16 md:w-[44rem] md:max-w-[92vw] md:-translate-x-1/2 md:rounded-2xl md:border md:data-[state=open]:slide-in-from-bottom-0 md:data-[state=open]:fade-in-0 min-[2800px]:[zoom:1.6]"
        >
          <div className="flex items-center justify-between gap-2">
            <Dialog.Title className="font-mono text-[13px] font-semibold uppercase tracking-[0.18em]">
              UK<span className="text-electric">Stats</span> LIVE channels
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close and return to the broadcast"
              className={`inline-flex size-11 items-center justify-center rounded-full text-night-muted hover:bg-night-panel hover:text-night-fg ${ring}`}
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            Switch to another UKStats broadcast. The current broadcast keeps playing while this is
            open.
          </Dialog.Description>
          <ul className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
            {LIVE_CHANNELS.map((c) => {
              const Icon = ICONS[c.icon];
              const on = c.id === current;
              const body = (
                <>
                  <Icon
                    aria-hidden="true"
                    className={`size-5 shrink-0 ${on ? "text-night" : "text-electric-soft"}`}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold leading-tight">
                      {c.name}
                    </span>
                    {on ? (
                      <span className="block text-[12px] font-semibold">Watching now</span>
                    ) : c.note ? (
                      <span className="block text-[12px] text-night-muted">{c.note}</span>
                    ) : null}
                  </span>
                </>
              );
              const box =
                "flex min-h-14 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left";
              return (
                <li key={c.id}>
                  {c.to ? (
                    <ChannelLink
                      c={c}
                      onGo={pick(c)}
                      className={`${box} ${ring} ${on ? "border-electric bg-electric text-night" : "border-night-line bg-night-panel/70 hover:border-electric"}`}
                    >
                      {body}
                    </ChannelLink>
                  ) : (
                    <div
                      aria-disabled="true"
                      className={`${box} border-dashed border-night-line/60 text-night-muted`}
                    >
                      {body}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The same channel list sent with the page itself, closed like any menu, so search engines and visitors without scripts can reach every broadcast; opened as a plain list when scripts are off. */
function LiveLinks({ current }: { current: string }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `#${LIVE_LINKS_ID}{display:none}` }} />
      <nav id={LIVE_LINKS_ID} aria-label="LIVE channels">
        <h2>UKStats LIVE channels</h2>
        <ul>
          {LIVE_CHANNELS.filter((c) => c.to && c.id !== current).map((c) => (
            <li key={c.id}>
              <ChannelLink c={c} />
            </li>
          ))}
          <li>
            <Link to="/home">Dashboard</Link>
          </li>
          <li>
            <Link to="/live">All LIVE sections</Link>
          </li>
          <li>
            <Link to="/advertise">Sponsor UKStats</Link>
          </li>
          <li>
            <Link to="/rent">Rent UKStats</Link>
          </li>
          <li>
            <Link to="/reports">PDF reports</Link>
          </li>
        </ul>
      </nav>
      <noscript
        dangerouslySetInnerHTML={{
          __html: `<style>#${LIVE_LINKS_ID}{display:block;position:fixed;inset:auto 0 0 0;z-index:60;max-height:50vh;overflow:auto;padding:12px 16px;background:#051D3F;color:#fff;font:14px/1.5 system-ui,sans-serif}#${LIVE_LINKS_ID} a{color:#fff;display:inline-block;padding:6px 0}#${LIVE_LINKS_ID} ul{list-style:none;margin:0;padding:0;columns:14rem}#${LIVE_LINKS_ID} h2{margin:0 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.1em}</style>`,
        }}
      />
    </>
  );
}

/** Navigation over a broadcast on its viewing page — never on a /broadcast output. Home, dashboard, channels, this section's figures, search, business, full screen and the existing control centre. Fades while nobody is using it and returns on pointer, touch, key or focus. */
export function BroadcastNav({
  current,
  explore,
  children,
}: {
  current: string;
  /** This channel's statistics page. */ explore: { section: string } | "energy";
  /** Extra viewing options shown inside the control centre. */ children?: React.ReactNode;
}) {
  const idle = useIdleFade();
  const fs = useFullscreen();
  return (
    <>
      <nav
        data-broadcast-nav
        aria-label="Broadcast navigation"
        className={`fixed left-1/2 top-[max(0.375rem,env(safe-area-inset-top))] z-50 flex max-w-[calc(100vw-0.5rem)] -translate-x-1/2 items-center gap-1 transition-opacity duration-500 focus-within:opacity-100 hover:opacity-100 motion-reduce:transition-none sm:gap-1.5 ${idle ? "opacity-30" : "opacity-95"}`}
      >
        <Link to="/" aria-label="Home — main UKStats live broadcast" className={round}>
          <Home aria-hidden="true" className="size-5" />
        </Link>
        <Link to="/home" aria-label="Dashboard" className={round}>
          <LayoutDashboard aria-hidden="true" className="size-5" />
        </Link>
        <LiveSelector current={current} className={round} />
        {explore === "energy" ? (
          <Link to="/live/energy" aria-label="Explore data — Energy statistics" className={round}>
            <BarChart3 aria-hidden="true" className="size-5" />
          </Link>
        ) : (
          <Link
            to="/live/$section"
            params={{ section: explore.section }}
            aria-label="Explore data — this section's statistics"
            className={round}
          >
            <BarChart3 aria-hidden="true" className="size-5" />
          </Link>
        )}
        <V2Menu className={round} search />
        <Link
          to="/advertise"
          aria-label="For business — sponsorship, rental and products"
          className={round}
        >
          <Briefcase aria-hidden="true" className="size-5" />
        </Link>
        {fs.can ? (
          <button
            type="button"
            onClick={fs.toggle}
            aria-label={fs.on ? "Exit full screen" : "Full screen"}
            className={round}
          >
            {fs.on ? (
              <Minimize aria-hidden="true" className="size-5" />
            ) : (
              <Maximize aria-hidden="true" className="size-5" />
            )}
          </button>
        ) : null}
        <V2Menu className={round}>{children}</V2Menu>
      </nav>
      <LiveLinks current={current} />
    </>
  );
}
