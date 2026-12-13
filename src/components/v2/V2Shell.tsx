import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, LayoutDashboard, LogIn, LogOut, Menu, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Radio, Search } from "lucide-react";
import { Wordmark } from "@/components/layout/SiteHeader";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { COUNTRIES } from "@/lib/countries";
import { V2_NAV, type V2NavItem } from "@/lib/v2-nav";

const UI_KEY = "ukstats-v2-ui";
type Ui = { nav: boolean; side: boolean };

/** Panel open/closed choices, kept on this device and read after the page is interactive. */
function useUi(): [Ui, (patch: Partial<Ui>) => void] {
  const [ui, setUi] = useState<Ui>({ nav: true, side: true });
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(UI_KEY) ?? "null") as Partial<Ui> | null; if (s) setUi((u) => ({ nav: s.nav ?? u.nav, side: s.side ?? u.side })); } catch { /* keep defaults */ }
  }, []);
  return [ui, (patch) => setUi((u) => { const next = { ...u, ...patch }; try { localStorage.setItem(UI_KEY, JSON.stringify(next)); } catch { /* private mode */ } return next; })];
}

const itemCls = "block rounded px-2 py-1.5 text-[13px] leading-snug text-night-muted hover:bg-night-panel hover:text-night-fg focus-visible:outline-2 focus-visible:outline-electric";

function NavLink({ item, onGo }: { item: V2NavItem; onGo?: () => void }) {
  if (item.category) return <Link to="/register" search={{ category: item.category, q: undefined }} onClick={onGo} className={itemCls}>{item.label}</Link>;
  if (item.metricId) return <Link to="/history/$metricId" params={{ metricId: item.metricId }} onClick={onGo} className={itemCls}>{item.label}</Link>;
  return <Link to={item.to} onClick={onGo} activeOptions={{ exact: true }} activeProps={{ className: "bg-night-panel text-night-fg" }} className={itemCls}>{item.label}</Link>;
}

function NavTree({ onGo }: { onGo?: () => void }) {
  return (
    <nav aria-label="Sections" className="flex flex-col gap-0.5">
      {V2_NAV.map((g, i) => (
        <details key={g.id} open={i < 3} className="group border-b border-night-line/50 py-1">
          <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between rounded px-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-night-fg hover:bg-night-panel focus-visible:outline-2 focus-visible:outline-electric">
            {g.name}<ChevronDown aria-hidden="true" className="size-3.5 text-night-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <ul className="pb-1">{g.items.map((it) => <li key={it.label}><NavLink item={it} {...(onGo ? { onGo } : {})} /></li>)}</ul>
        </details>
      ))}
    </nav>
  );
}

function CountrySelect() {
  const navigate = useNavigate();
  return (
    <label className="flex shrink-0 items-center">
      <span className="sr-only">Country</span>
      <select
        defaultValue="uk"
        onChange={(e) => { const v = e.target.value; if (v === "world") void navigate({ to: "/world", search: { figure: undefined } }); else if (v !== "uk") void navigate({ to: "/$country", params: { country: v } }); }}
        className="h-9 max-w-[9.5rem] rounded border border-night-line bg-night-panel px-2 text-[13px] text-night-fg focus-visible:outline-2 focus-visible:outline-electric"
      >
        <option value="uk">United Kingdom</option>
        <option value="world">World rankings</option>
        {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </select>
    </label>
  );
}

const barBtn = "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-2.5 text-[13px] text-night-muted hover:bg-night-panel hover:text-night-fg focus-visible:outline-2 focus-visible:outline-electric";

/** V2 frame: compact top bar, collapsible sections on the left, dashboard in the middle, collapsible context panel on the right. */
export function V2Shell({ children, side }: { children: ReactNode; side: ReactNode }) {
  const [ui, setUi] = useUi();
  const [menu, setMenu] = useState(false);
  const { signedIn } = useAuth();
  return (
    <div className="min-h-screen bg-night text-night-fg">
      <header className="sticky top-0 z-40 border-b border-night-line bg-night/95 backdrop-blur-md">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
        <div className="flex h-12 items-center gap-2 px-3">
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger asChild><button type="button" aria-label="Open sections menu" className={`${barBtn} lg:hidden`}><Menu aria-hidden="true" className="size-5" /></button></SheetTrigger>
            <SheetContent side="left" className="w-[19rem] overflow-y-auto border-night-line bg-night p-3 text-night-fg">
              <SheetTitle className="px-2 pb-2 text-night-fg">Sections</SheetTitle>
              <NavTree onGo={() => setMenu(false)} />
            </SheetContent>
          </Sheet>
          <button type="button" onClick={() => setUi({ nav: !ui.nav })} aria-pressed={ui.nav} aria-label={ui.nav ? "Hide sections" : "Show sections"} className={`${barBtn} max-lg:hidden`}>
            {ui.nav ? <PanelLeftClose aria-hidden="true" className="size-4" /> : <PanelLeftOpen aria-hidden="true" className="size-4" />}
          </button>
          <Wordmark />
          <form action="/register" method="get" role="search" className="relative ml-2 min-w-0 flex-1 md:max-w-md">
            <label htmlFor="v2-search" className="sr-only">Search UK statistics</label>
            <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-night-muted" />
            <input id="v2-search" name="q" type="search" placeholder="Search — debt, inflation, crime…" className="h-9 w-full rounded border border-night-line bg-night-panel pl-8 pr-2 text-[13px] text-night-fg placeholder:text-night-muted focus-visible:outline-2 focus-visible:outline-electric" />
          </form>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <span className="max-sm:hidden"><CountrySelect /></span>
            <Link to="/live" className={barBtn}><Radio aria-hidden="true" className="size-4 text-onair" /><span className="max-md:sr-only">Broadcast</span></Link>
            <Link to="/my-pages" className={`${barBtn} max-md:hidden`}><LayoutDashboard aria-hidden="true" className="size-4" />My dashboard</Link>
            <ThemeToggle />
            {signedIn
              ? <button type="button" onClick={() => void supabase.auth.signOut()} className={`${barBtn} max-sm:hidden`}><LogOut aria-hidden="true" className="size-4" />Sign out</button>
              : <Link to="/auth" className={`${barBtn} max-sm:hidden`}><LogIn aria-hidden="true" className="size-4" />Sign in</Link>}
            <button type="button" onClick={() => setUi({ side: !ui.side })} aria-pressed={ui.side} aria-label={ui.side ? "Hide releases panel" : "Show releases panel"} className={`${barBtn} max-xl:hidden`}>
              {ui.side ? <PanelRightClose aria-hidden="true" className="size-4" /> : <PanelRightOpen aria-hidden="true" className="size-4" />}
            </button>
          </div>
        </div>
        <div className="flex gap-2 border-t border-night-line/60 px-3 py-1.5 sm:hidden"><CountrySelect /><Link to="/my-pages" className={barBtn}><LayoutDashboard aria-hidden="true" className="size-4" />My dashboard</Link></div>
        <nav aria-label="Jump to" className="flex gap-1 overflow-x-auto border-t border-night-line/60 px-3 py-1.5 lg:hidden">
          {V2_NAV.slice(1, 8).map((g) => <a key={g.id} href={`#v2-${g.id}`} className="shrink-0 rounded-full border border-night-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-night-muted hover:text-night-fg">{g.name}</a>)}
        </nav>
      </header>
      <div className="flex">
        {ui.nav ? <aside className="sticky top-12 h-[calc(100dvh-3rem)] w-60 shrink-0 overflow-y-auto border-r border-night-line p-2 max-lg:hidden"><NavTree /></aside> : null}
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-3 sm:p-4">{children}</main>
        {ui.side ? <aside aria-label="Releases and more" className="sticky top-12 h-[calc(100dvh-3rem)] w-80 shrink-0 overflow-y-auto border-l border-night-line p-3 max-xl:hidden">{side}</aside> : null}
      </div>
      <div className="border-t border-night-line p-3 xl:hidden">{side}</div>
    </div>
  );
}
