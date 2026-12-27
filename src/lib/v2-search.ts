// Control-centre search. Pure: it only matches names of things the site already has (no AI, no network).
import { COUNTRIES } from "@/lib/countries";
import { GAME_DEFS } from "@/lib/games";
import { LIVE_MODULES } from "@/lib/live/source";
import { REGIONS } from "@/lib/regions";
import { matchesMetric } from "@/lib/stat-search";
import type { Metric } from "@/lib/uk-stats";
import { V2_NAV, type V2NavItem } from "@/lib/v2-nav";

export const SEARCH_GROUPS = [
  "Statistics",
  "Countries",
  "LIVE sections",
  "Places",
  "Games",
  "Business",
  "Pages",
] as const;
export type SearchGroup = (typeof SEARCH_GROUPS)[number];
export interface SearchHit {
  label: string;
  hint?: string;
  item: V2NavItem;
}
export interface SearchResults {
  group: SearchGroup;
  hits: SearchHit[];
  more: number;
}
export const MIN_QUERY = 2;

const words = (q: string) => q.trim().toLocaleLowerCase("en-GB").split(/\s+/).filter(Boolean);
const has = (text: string, ws: string[]) => {
  const t = text.toLocaleLowerCase("en-GB");
  return ws.every((w) => t.includes(w));
};

const GAME_PATH: Record<string, string> = {
  "daily-5": "/games/daily",
  "britain-by-the-numbers": "/games/britain-by-the-numbers",
};
const GAMES: SearchHit[] = Object.entries(GAME_DEFS).map(([id, g]) => {
  const to = GAME_PATH[id];
  return {
    label: g.title,
    item: to ? { label: g.title, to } : { label: g.title, to: "/games/$game", game: id },
  };
});
const COUNTRY_HITS: SearchHit[] = [
  {
    label: "United Kingdom",
    hint: "All UK statistics",
    item: { label: "United Kingdom", to: "/register" },
  },
  ...COUNTRIES.map((c) => ({
    label: c.name,
    hint: c.office,
    item: { label: c.name, to: "/$country", country: c.code },
  })),
];
const LIVE_HITS: SearchHit[] = LIVE_MODULES.map((m) => ({
  label: `${m.name} LIVE`,
  item: m.section
    ? { label: `${m.name} LIVE`, to: "/live/$section", section: m.section }
    : { label: `${m.name} LIVE`, to: m.to ?? "/live" },
}));
const PLACE_HITS: SearchHit[] = REGIONS.map((r) => ({
  label: r.name,
  hint: "Regional dashboard",
  item: { label: r.name, to: "/regions/$slug", region: r.slug },
}));
const PAGES = V2_NAV.flatMap((g) => g.items.map((item) => ({ g, item })));
const BUSINESS: SearchHit[] = PAGES.filter((p) => p.g.id === "business").map((p) => ({
  label: p.item.label,
  item: p.item,
}));
const OTHER: SearchHit[] = PAGES.filter((p) => p.g.id !== "business").map((p) => ({
  label: p.item.label,
  hint: p.g.name,
  item: p.item,
}));

/** Grouped matches for what the visitor typed; every word must appear. Empty until the query has MIN_QUERY characters. */
export function searchAll(
  query: string,
  metrics: Pick<Metric, "id" | "title" | "source" | "category" | "subcategory">[],
  perGroup = 5,
): SearchResults[] {
  const ws = words(query);
  if (query.trim().length < MIN_QUERY || !ws.length) return [];
  const pick = (hits: SearchHit[]) => hits.filter((h) => has(`${h.label} ${h.hint ?? ""}`, ws));
  const found: Record<SearchGroup, SearchHit[]> = {
    Statistics: metrics
      .filter((m) => matchesMetric(m, query))
      .map((m) => ({
        label: m.title,
        hint: m.source,
        item: { label: m.title, to: "/explained/$metricId", metricId: m.id },
      })),
    Countries: pick(COUNTRY_HITS),
    "LIVE sections": pick(LIVE_HITS),
    Places: pick(PLACE_HITS),
    Games: pick(GAMES),
    Business: pick(BUSINESS),
    Pages: pick(OTHER),
  };
  return SEARCH_GROUPS.flatMap((group) => {
    const all = found[group];
    return all.length
      ? [{ group, hits: all.slice(0, perGroup), more: Math.max(0, all.length - perGroup) }]
      : [];
  });
}

/** Recent searches, newest first, no repeats, kept short. */
export const MAX_RECENT = 5;
export function addRecent(list: string[], query: string): string[] {
  const q = query.trim().slice(0, 60);
  if (q.length < MIN_QUERY) return list;
  return [
    q,
    ...list.filter((x) => x.toLocaleLowerCase("en-GB") !== q.toLocaleLowerCase("en-GB")),
  ].slice(0, MAX_RECENT);
}
