import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  ChevronRight,
  Compass,
  FileSearch,
  Globe2,
  Info,
  Menu,
  Radio,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { statsQuery } from "@/lib/broadcast-queries";
import { GoLink } from "@/components/v2/V2Links";
import type { StatsPayload } from "@/lib/uk-stats";
import { chooseLayout } from "@/lib/v2-layout";
import { V2_NAV, type V2NavItem } from "@/lib/v2-nav";
import { addRecent, MIN_QUERY, searchAll } from "@/lib/v2-search";

const ICONS: Record<string, LucideIcon> = {
  uk: BarChart3,
  live: Radio,
  world: Globe2,
  investigations: FileSearch,
  business: Briefcase,
  about: Info,
};
const RECENT_KEY = "ukstats_v2_recent";
const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric";
const row = `flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] leading-snug text-night-muted hover:bg-night-panel hover:text-night-fg min-[1800px]:min-h-14 min-[1800px]:text-[17px] ${ring}`;
const heading =
  "px-3 pb-1 pt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-night-muted";

const readRecent = (): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
};

/** Shared control centre: search, an optional viewing block, then the six categories. It stays outside BroadcastView, so clean broadcast URLs never render it. */
export function V2Menu({
  className,
  children,
  search = false,
  label,
  overBroadcast = true,
}: {
  className: string;
  /** Words shown beside the menu icon, so the button reads as a menu at a glance. */ label?: string;
  children?: ReactNode;
  /** A second button that opens the same panel with the search field ready. */ search?: boolean;
  /** Whether a live broadcast continues behind the panel; the London homepage passes false. */ overBroadcast?: boolean;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<"right" | "bottom">("right");
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const searched = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  const onOpen = useCallback((next: boolean) => {
    if (next) {
      // Upright phones get a bottom sheet; every other screen a side panel beside the page.
      setSide(chooseLayout(innerWidth, innerHeight) === "portrait" ? "bottom" : "right");
      setRecent(readRecent());
      setCat(null);
      setQ("");
      searched.current = false;
      window.__lovableEvents?.track?.("project.control_centre_opened", {});
    }
    setOpen(next);
  }, []);

  // Figures the page already loaded; searching never asks the server for anything.
  const metrics = useMemo(
    () => (open ? (qc.getQueryData<StatsPayload>(statsQuery.queryKey)?.metrics ?? []) : []),
    [open, qc],
  );
  const results = useMemo(() => searchAll(q, metrics), [q, metrics]);
  const searching = q.trim().length >= MIN_QUERY;
  const group = V2_NAV.find((g) => g.id === cat) ?? null;

  const onType = (v: string) => {
    setQ(v);
    if (v.trim().length >= MIN_QUERY && !searched.current) {
      searched.current = true;
      window.__lovableEvents?.track?.("project.nav_search_used", {});
    }
  };
  const pickCat = (id: string) => {
    setCat(id);
    window.__lovableEvents?.track?.("project.nav_category_selected", { category: id });
  };
  const go = (item: V2NavItem, via: "menu" | "search", groupName: string) => () => {
    window.__lovableEvents?.track?.("project.nav_destination_selected", {
      to: item.to,
      via,
      group: groupName,
      commercial: !!item.commercial,
    });
    if (via === "search") {
      const next = addRecent(readRecent(), q);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
    }
    setOpen(false);
  };

  // Moving between views puts focus on the new view's first control, so keyboards and TV remotes are never left on a control that has gone.
  useEffect(() => {
    if (open && cat) panel.current?.querySelector<HTMLElement>("[data-back]")?.focus();
  }, [open, cat]);

  // Arrow keys (keyboards, TV remotes, console pads) step through the panel; Back leaves a category first, then the panel.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const inField = e.target instanceof HTMLInputElement;
    if (
      (e.key === "BrowserBack" || e.key === "GoBack" || (e.key === "Backspace" && !inField)) &&
      cat
    ) {
      e.preventDefault();
      setCat(null);
      return;
    }
    const fwd = e.key === "ArrowDown" || (e.key === "ArrowRight" && !inField),
      back = e.key === "ArrowUp" || (e.key === "ArrowLeft" && !inField);
    if (!fwd && !back) return;
    if (e.target instanceof HTMLInputElement && e.target.type === "range") return;
    const els = [
      ...(panel.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input") ??
        []),
    ].filter((el) => el.offsetParent !== null);
    const i = els.indexOf(document.activeElement as HTMLElement);
    const to = els[fwd ? Math.min(els.length - 1, i + 1) : Math.max(0, i - 1)];
    if (to) {
      e.preventDefault();
      to.focus();
      to.scrollIntoView({ block: "nearest" });
    }
  };

  const shape =
    side === "bottom"
      ? "inset-x-0 bottom-0 max-h-[86dvh] rounded-t-2xl border-t pb-[max(0.75rem,env(safe-area-inset-bottom))] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom"
      : "inset-y-0 right-0 w-[24rem] max-w-[88vw] border-l pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right min-[1800px]:w-[34rem] min-[2800px]:[zoom:1.6]";

  return (
    <Dialog.Root open={open} onOpenChange={onOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={search ? "Search UKStats" : "Open menu"}
          className={className}
        >
          {search ? (
            <Search aria-hidden="true" className="size-5" />
          ) : (
            <Menu aria-hidden="true" className="size-5" />
          )}
          {label ? <span>{label}</span> : null}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        {/* A light veil only: the page stays visible behind the panel. */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/35 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          ref={panel}
          onKeyDown={onKey}
          onOpenAutoFocus={(e) => {
            if (search) {
              e.preventDefault();
              field.current?.focus();
            }
          }}
          data-control-centre={side}
          className={`fixed z-50 flex flex-col overflow-y-auto overscroll-contain border-night-line bg-night/95 p-3 text-night-fg shadow-2xl backdrop-blur-md duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in motion-reduce:animate-none ${shape}`}
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <Dialog.Title className="font-mono text-[13px] font-semibold uppercase tracking-[0.18em] text-night-fg">
              UK<span className="text-electric">Stats</span> control centre
            </Dialog.Title>
            <Dialog.Close
              className={`inline-flex size-11 items-center justify-center rounded-full text-night-muted hover:bg-night-panel hover:text-night-fg ${ring}`}
              aria-label={overBroadcast ? "Close menu and return to the broadcast" : "Close menu"}
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            {overBroadcast
              ? "Search, viewing controls and every section of UKStats. The broadcast keeps playing while this is open."
              : "Search and explore every section of UKStats."}
          </Dialog.Description>

          <div role="search" className="relative mt-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-night-muted"
            />
            {/* 16px text so phones do not zoom the page when the field takes focus. */}
            <input
              ref={field}
              type="search"
              value={q}
              onChange={(e) => onType(e.target.value)}
              aria-label="Search UKStats"
              placeholder="Search statistics, countries, pages…"
              autoComplete="off"
              enterKeyHint="search"
              className={`h-12 w-full rounded-xl border border-night-line bg-night-panel pl-9 pr-3 text-[16px] text-night-fg placeholder:text-night-muted min-[1800px]:h-14 ${ring}`}
            />
          </div>

          {searching ? (
            <div aria-live="polite" className="mt-1">
              {results.length === 0 ? (
                <p className="px-3 py-4 text-[14px] text-night-muted">
                  Nothing on UKStats matches “{q.trim()}”.
                </p>
              ) : (
                results.map((r) => (
                  <section key={r.group} aria-label={r.group}>
                    <h3 className={heading}>
                      {r.group}
                      {r.more ? ` · ${r.more} more — keep typing` : ""}
                    </h3>
                    <ul>
                      {r.hits.map((h) => (
                        <li key={`${h.label}|${h.item.to}|${h.item.metricId ?? ""}`}>
                          <GoLink
                            item={h.item}
                            onGo={go(h.item, "search", r.group)}
                            className={row}
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-night-fg">{h.label}</span>
                              {h.hint ? (
                                <span className="block truncate text-[12px] text-night-muted">
                                  {h.hint}
                                </span>
                              ) : null}
                            </span>
                            <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
                          </GoLink>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </div>
          ) : group ? (
            <nav aria-label={group.name} className="mt-2">
              <button
                type="button"
                data-back
                onClick={() => setCat(null)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-night-fg hover:bg-night-panel ${ring}`}
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                All sections
              </button>
              <h2 className="px-3 pt-2 text-[18px] font-semibold text-night-fg">{group.name}</h2>
              <ul>
                {group.items.map((it, i) => (
                  <li key={it.label}>
                    {it.sub && it.sub !== group.items[i - 1]?.sub ? (
                      <h3 className={heading}>{it.sub}</h3>
                    ) : null}
                    <GoLink item={it} onGo={go(it, "menu", group.id)} className={row}>
                      <span className="min-w-0">{it.label}</span>
                      <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
                    </GoLink>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            <>
              {recent.length ? (
                <section
                  aria-label="Recent searches"
                  className="mt-2 flex flex-wrap items-center gap-1.5 px-1"
                >
                  <h3 className="mr-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-night-muted">
                    Recent
                  </h3>
                  {recent.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onType(r)}
                      className={`min-h-9 rounded-full border border-night-line px-3 text-[13px] text-night-fg hover:bg-night-panel ${ring}`}
                    >
                      {r}
                    </button>
                  ))}
                </section>
              ) : null}
              <div className="mt-3">{children}</div>
              <nav aria-label="Sections" className="grid grid-cols-2 gap-2">
                {V2_NAV.map((g) => {
                  const Icon = ICONS[g.id] ?? Compass;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => pickCat(g.id)}
                      className={`flex min-h-24 flex-col items-start gap-1.5 rounded-xl border border-night-line bg-night-panel/70 p-3 text-left hover:border-electric hover:bg-night-panel min-[1800px]:min-h-32 min-[1800px]:p-4 ${ring}`}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-5 text-electric-soft min-[1800px]:size-7"
                      />
                      <span className="text-[14px] font-semibold leading-tight text-night-fg min-[1800px]:text-[18px]">
                        {g.name}
                      </span>
                      <span className="text-[12px] leading-snug text-night-muted min-[1800px]:text-[14px]">
                        {g.blurb}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
