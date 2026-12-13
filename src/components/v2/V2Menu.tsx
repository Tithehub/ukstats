import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { V2_NAV, type V2NavItem } from "@/lib/v2-nav";

const itemCls = "block rounded px-2 py-2 text-[14px] leading-snug text-night-muted hover:bg-night-panel hover:text-night-fg focus-visible:outline-2 focus-visible:outline-electric";

function NavLink({ item, onGo }: { item: V2NavItem; onGo: () => void }) {
  if (item.category) return <Link to="/register" search={{ category: item.category, q: undefined }} onClick={onGo} className={itemCls}>{item.label}</Link>;
  if (item.metricId) return <Link to="/history/$metricId" params={{ metricId: item.metricId }} onClick={onGo} className={itemCls}>{item.label}</Link>;
  return <Link to={item.to} onClick={onGo} className={itemCls}>{item.label}</Link>;
}

/** Home-page-only menu: one small button over the broadcast, opening as an overlay. Top centre is the one spot where the broadcast frame shows nothing (the clock is top right, the logo top left). It sits outside the broadcast component, so broadcast URLs never render it. */
export function V2Menu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Open menu" className="fixed left-1/2 top-[max(0.375rem,env(safe-area-inset-top))] z-40 inline-flex size-10 -translate-x-1/2 items-center justify-center rounded-full border border-night-line/70 bg-night/60 text-night-fg opacity-70 backdrop-blur-md transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-electric motion-reduce:transition-none">
          <Menu aria-hidden="true" className="size-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[20rem] max-w-[88vw] overflow-y-auto border-night-line bg-night p-3 text-night-fg">
        <SheetTitle className="px-2 text-night-fg">UKStats</SheetTitle>
        <SheetDescription className="px-2 pb-2 text-[12.5px] text-night-muted">Every page on the site.</SheetDescription>
        <nav aria-label="Site menu" className="flex flex-col">
          {V2_NAV.map((g, i) => (
            <details key={g.id} open={i === 0} className="group border-b border-night-line/50 py-1">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded px-2 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-night-fg hover:bg-night-panel focus-visible:outline-2 focus-visible:outline-electric">
                {g.name}<ChevronDown aria-hidden="true" className="size-4 text-night-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <ul className="pb-1">{g.items.map((it) => <li key={it.label}><NavLink item={it} onGo={close} /></li>)}</ul>
            </details>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
