import { SCANDALS } from "@/lib/scandals.data";
import { COUNTRIES } from "@/lib/countries";
import { ES_DEFS } from "@/lib/eurostat";
import { brandFromHost, isGlobalPath, SITES } from "@/lib/site-host";
import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { ANSWER_TOPICS } from "@/lib/answer-topics";
import { COUNCILS, EXPENDITURE_CATEGORIES } from "@/lib/spending.data";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

// Only public, indexable pages. /my-pages and /embed/* are noindex, and
// /p/$slug pages are private, time-limited links.
const entries: SitemapEntry[] = [
  { path: "/", changefreq: "hourly", priority: "1.0" },
  { path: "/home", changefreq: "hourly", priority: "0.9" },
  { path: "/register", changefreq: "hourly", priority: "0.9" },
  { path: "/daily", changefreq: "daily", priority: "0.9" },
  { path: "/maps", changefreq: "daily", priority: "0.8" },
  { path: "/tax-vs-welfare", changefreq: "weekly", priority: "0.8" },
  { path: "/foreign-aid", changefreq: "weekly", priority: "0.8" },
  { path: "/polling", changefreq: "daily", priority: "0.8" },
  { path: "/restore-britain", changefreq: "weekly", priority: "0.6" },
  { path: "/preparedness", changefreq: "monthly", priority: "0.6" },
  { path: "/globe", changefreq: "hourly", priority: "0.7" },
  { path: "/parties", changefreq: "weekly", priority: "0.8" },
  { path: "/governments", changefreq: "weekly", priority: "0.8" },
  { path: "/widget", changefreq: "monthly", priority: "0.8" },
  { path: "/embed", changefreq: "monthly", priority: "0.8" },
  { path: "/create", changefreq: "monthly", priority: "0.6" },
  { path: "/support", changefreq: "monthly", priority: "0.5" },
  { path: "/advertise", changefreq: "monthly", priority: "0.4" },
  { path: "/sponsors", changefreq: "weekly", priority: "0.4" },
  { path: "/business-directory", changefreq: "weekly", priority: "0.5" },
  { path: "/about", changefreq: "monthly", priority: "0.6" },
  { path: "/licensing", changefreq: "monthly", priority: "0.6" },
  { path: "/bespoke", changefreq: "monthly", priority: "0.5" },
  { path: "/editorial-standards", changefreq: "monthly", priority: "0.6" },
  { path: "/business-model", changefreq: "monthly", priority: "0.5" },
  { path: "/press", changefreq: "monthly", priority: "0.5" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/cookies", changefreq: "yearly", priority: "0.3" },
  ...[
    "economy",
    "population",
    "property",
    "weather",
    "transport",
    "employment",
    "healthcare",
    "environment",
    "government",
  ].map((id) => ({ path: `/live/${id}`, changefreq: "daily" as const, priority: "0.7" })),
  { path: "/contact", changefreq: "yearly", priority: "0.4" },
  { path: "/coverage", changefreq: "weekly", priority: "0.6" },
  { path: "/api-docs", changefreq: "monthly", priority: "0.5" },
  { path: "/countries", changefreq: "weekly", priority: "0.8" },
  { path: "/compare-countries", changefreq: "daily", priority: "0.8" },
  { path: "/online-speech", changefreq: "weekly", priority: "0.6" },
  { path: "/grooming-gangs-inquiry", changefreq: "weekly", priority: "0.7" },
  { path: "/sexual-offence-convictions-by-nationality", changefreq: "monthly", priority: "0.8" },
  { path: "/not-published", changefreq: "daily", priority: "0.7" },
  { path: "/scandals", changefreq: "weekly", priority: "0.7" },
  ...SCANDALS.map((s) => ({
    path: `/scandals/${s.slug}`,
    changefreq: "monthly" as const,
    priority: "0.6",
  })),
  { path: "/education", changefreq: "weekly", priority: "0.8" },
  { path: "/games", changefreq: "daily", priority: "0.8" },
  { path: "/games/daily", changefreq: "daily", priority: "0.7" },
  { path: "/games/britain-by-the-numbers", changefreq: "weekly", priority: "0.7" },
  { path: "/games/aim-high-vote-lowe", changefreq: "monthly", priority: "0.5" },
  ...[
    "higher-or-lower",
    "guess-the-number",
    "rank-the-world",
    "guess-the-flag",
    "english-history",
    "world-knowledge",
  ].map((g) => ({ path: `/games/${g}`, changefreq: "weekly" as const, priority: "0.6" })),
  { path: "/education/schools", changefreq: "daily", priority: "0.7" },
  { path: "/education/universities", changefreq: "weekly", priority: "0.6" },
  { path: "/spending", changefreq: "weekly", priority: "0.7" },
  ...EXPENDITURE_CATEGORIES.map((c) => ({
    path: `/spending/type/${c.slug}`,
    changefreq: "monthly" as const,
    priority: "0.5",
  })),
  ...COUNCILS.map((c) => ({
    path: `/spending/${c.slug}`,
    changefreq: "monthly" as const,
    priority: "0.5",
  })),
  { path: "/live", changefreq: "hourly", priority: "0.7" },
  { path: "/live/energy", changefreq: "hourly", priority: "0.8" },
  { path: "/live/energy/prices", changefreq: "monthly", priority: "0.8" },
  { path: "/reports", changefreq: "daily", priority: "0.6" },
  { path: "/rent", changefreq: "monthly", priority: "0.5" },
  { path: "/safest-places", changefreq: "weekly", priority: "0.7" },
  { path: "/happiest-places", changefreq: "weekly", priority: "0.7" },
  { path: "/politics-explained", changefreq: "monthly", priority: "0.6" },
  { path: "/founding-documents", changefreq: "monthly", priority: "0.6" },
  { path: "/citizen-journalists", changefreq: "weekly", priority: "0.6" },
  { path: "/move-compare", changefreq: "monthly", priority: "0.6" },
  { path: "/gold", changefreq: "weekly", priority: "0.7" },
  { path: "/small-boats", changefreq: "weekly", priority: "0.8" },
  { path: "/world", changefreq: "weekly", priority: "0.8" },
  { path: "/world-compare", changefreq: "weekly", priority: "0.8" },
  ...ANSWER_TOPICS.map((topic) => ({
    path: `/answers/${topic.slug}`,
    changefreq: "weekly" as const,
    priority: "0.7",
  })),
  { path: "/sources", changefreq: "monthly", priority: "0.6" },
  { path: "/global", changefreq: "monthly", priority: "0.6" },
  ...COUNTRIES.map((c) => ({ path: `/${c.code}`, changefreq: "daily" as const, priority: "0.7" })),
  ...COUNTRIES.flatMap((c) =>
    ["calendar", "status", "sources"].map((page) => ({
      path: `/${c.code}/${page}`,
      changefreq: "daily" as const,
      priority: "0.5",
    })),
  ),
  ...COUNTRIES.filter((c) => c.eurostat).flatMap((c) =>
    ES_DEFS.flatMap((d) =>
      ["history", "explained"].map((page) => ({
        path: `/${c.code}/${page}/${d.id}`,
        changefreq: "monthly" as const,
        priority: "0.5",
      })),
    ),
  ),
  { path: "/compare", changefreq: "weekly", priority: "0.7" },
  { path: "/calendar", changefreq: "daily", priority: "0.7" },
  { path: "/status", changefreq: "daily", priority: "0.5" },
  { path: "/regions", changefreq: "weekly", priority: "0.8" },
  { path: "/regions/north-east", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/north-west", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/yorkshire-and-the-humber", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/east-midlands", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/west-midlands", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/east-of-england", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/london", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/south-east", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/south-west", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/scotland", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/wales", changefreq: "weekly", priority: "0.6" },
  { path: "/regions/northern-ireland", changefreq: "weekly", priority: "0.6" },
  { path: "/explained/uk-national-debt", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-net-borrowing", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-cpi", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-unemployment", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-house-prices", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-net-migration", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-irregular-arrivals-ytd", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-terror-threat", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-foreign-aid", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-street-crime", changefreq: "monthly", priority: "0.6" },
  { path: "/explained/uk-population", changefreq: "monthly", priority: "0.6" },
];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        // Each address lists only the pages it is the main address for.
        const brand = brandFromHost(new URL(request.url).host);
        const BASE_URL = SITES[brand].origin;
        // UK remains the primary address while the global domain redirects to it.
        const mine = (e: SitemapEntry) => brand === "uk" || e.path === "/" || isGlobalPath(e.path);
        // Every recorded daily statement is a permanent, indexable page.
        const dayEntries: SitemapEntry[] = [];
        try {
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
          const supabase = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
            auth: { persistSession: false },
            global: {
              fetch: (input, init) => {
                const h = new Headers(init?.headers);
                if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
                  h.delete("Authorization");
                h.set("apikey", key);
                return fetch(input, { ...init, headers: h });
              },
            },
          });
          const { data } = await supabase.rpc("list_daily_briefings", { max_rows: 1000 });
          for (const d of data ?? []) {
            dayEntries.push({
              path: `/daily/${d.briefing_date}`,
              changefreq: "never",
              priority: "0.5",
            });
          }
        } catch {
          // A sitemap must still render if the archive is briefly unavailable.
        }

        const explained: SitemapEntry[] = [];
        const have = new Set(entries.map((e) => e.path));
        const add = (path: string, changefreq: SitemapEntry["changefreq"], priority: string) => {
          if (!have.has(path)) {
            have.add(path);
            explained.push({ path, ...(changefreq ? { changefreq } : {}), priority });
          }
        };
        try {
          const { getUkStats, ONS_DEFS } = await import("@/lib/uk-stats.functions");
          // Every UK series with a history page is listed by its fixed id, so a
          // publisher being briefly unreachable never drops its page from the sitemap.
          for (const id of [
            ...ONS_DEFS.map((d) => d.id),
            "uk-house-prices",
            "uk-foreign-aid",
            "uk-foreign-aid-gni",
          ]) {
            add(`/explained/${id}`, "monthly", "0.5");
            add(`/history/${id}`, "weekly", "0.6");
          }
          for (const m of (await getUkStats()).metrics) {
            add(`/explained/${m.id}`, "monthly", "0.5");
            // History pages carry the Dataset markup Google Dataset Search reads.
            if (m.hasHistory) add(`/history/${m.id}`, "weekly", "0.6");
          }
        } catch {
          // Keep the static sitemap if figures are briefly unavailable.
        }

        // Countries on national (non-Eurostat) feeds: one explainer and one history page per figure.
        try {
          const { loadCountryStats } = await import("@/lib/countries.server");
          for (const code of ["us", "ca", "au"]) {
            for (const m of (await loadCountryStats(code))?.metrics ?? []) {
              // "coverage-…" rows are notes about topics with no figure, not figures.
              if (m.id.startsWith("coverage-")) continue;
              add(`/${code}/explained/${m.id}`, "monthly", "0.5");
              // A history page is listed only where the publisher's feed returned a figure.
              if (m.value !== null) add(`/${code}/history/${m.id}`, "monthly", "0.5");
            }
          }
        } catch {
          // Keep the rest of the sitemap if a country snapshot is briefly unavailable.
        }

        const worldEntries: SitemapEntry[] = [];
        try {
          const { loadWorld } = await import("@/lib/world.server");
          const world = await loadWorld();
          for (const country of world?.countries ?? []) {
            worldEntries.push({
              path: `/world/${country.iso3.toLowerCase()}`,
              changefreq: "weekly",
              priority: "0.7",
            });
          }
        } catch {
          /* retain the static sitemap if the world snapshot is unavailable */
        }

        const urls = [...entries, ...explained, ...dayEntries, ...worldEntries]
          .filter(mine)
          .map((e) =>
            [
              `  <url>`,
              `    <loc>${BASE_URL}${e.path}</loc>`,
              e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
              e.priority ? `    <priority>${e.priority}</priority>` : null,
              `  </url>`,
            ]
              .filter(Boolean)
              .join("\n"),
          );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
