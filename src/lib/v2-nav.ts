import { CHAT_ENABLED } from "@/lib/chat-flag";
import type { Category } from "@/lib/uk-stats";

/** One place in the control centre. Every entry points at a page that already exists; nothing here is a placeholder. */
export interface V2NavItem {
  label: string;
  /** Existing route path. */
  to: string;
  /** Opens the register filtered to this published category. */
  category?: Category;
  /** Opens the published history or explainer of this figure. */
  metricId?: string;
  /** Opens this LIVE section. */
  section?: string;
  /** Opens this country's register. */
  country?: string;
  /** Opens this regional dashboard. */
  region?: string;
  /** Opens this game. */
  game?: string;
  /** Sub-heading the entry sits under inside its category. */
  sub?: string;
  /** A paid or commercial product page — counted when measuring how visitors find them. */
  commercial?: boolean;
  /** Needs a signed-in account; the site header lists these only for signed-in visitors. */
  account?: boolean;
}
export interface V2NavGroup {
  id: string;
  name: string;
  blurb: string;
  items: V2NavItem[];
}

const reg = (label: string, category: Category): V2NavItem => ({
  label,
  to: "/register",
  category,
});
const under = (sub: string, items: V2NavItem[]): V2NavItem[] => items.map((i) => ({ ...i, sub }));
const paid = (label: string, to: string): V2NavItem => ({ label, to, commercial: true });

const LIVE_NAMES = [
  "Economy",
  "Population",
  "Property",
  "Weather",
  "Transport",
  "Employment",
  "Healthcare",
  "Environment",
  "Government",
];
const mine = (label: string, to: string): V2NavItem => ({ label, to, account: true });

/** The one list of pages behind every menu: the control centre, the site header menu, page search and the footer. Six groups, in order; the Founder's Dedication stays last. */
export const V2_NAV: V2NavGroup[] = [
  {
    id: "uk",
    name: "UK Data",
    blurb: "Every UK figure by topic, with its source and date",
    items: [
      ...under("Start here", [
        { label: "London home — Britain in numbers", to: "/" },
        { label: "Statistics dashboard", to: "/home" },
        { label: "All UK statistics", to: "/register" },
        { label: "Compare figures", to: "/compare" },
      ]),
      ...under("Economy", [
        reg("Public finances, GDP & jobs", "Finance"),
        reg("Inflation & cost of living", "Cost of living"),
        { label: "National debt history", to: "/history/$metricId", metricId: "uk-national-debt" },
        { label: "Tax vs welfare", to: "/tax-vs-welfare" },
        { label: "Public & council spending", to: "/spending" },
        { label: "Foreign aid", to: "/foreign-aid" },
      ]),
      ...under("People & housing", [
        reg("Population & migration", "Population & migration"),
        reg("Visas & lawful routes", "Immigration"),
        reg("Irregular immigration & cost", "Irregular immigration & cost"),
        reg("Housing figures", "Housing"),
        { label: "House price history", to: "/history/$metricId", metricId: "uk-house-prices" },
      ]),
      ...under("Crime, health & education", [
        reg("Crime", "Crime"),
        { label: "City crime rankings", to: "/safest-places" },
        reg("Defence & security", "Defence & security"),
        { label: "Online speech", to: "/online-speech" },
        reg("NHS & doctors", "NHS & doctors"),
        { label: "Education — schools & universities", to: "/education" },
      ]),
      ...under("Politics", [
        { label: "Polling", to: "/polling" },
        { label: "Political party comparison", to: "/parties" },
        { label: "Governments", to: "/governments" },
        { label: "Politics explained", to: "/politics-explained" },
        { label: "Founding documents", to: "/founding-documents" },
      ]),
      ...under("Places", [
        { label: "Maps", to: "/maps" },
        { label: "UK regions", to: "/regions" },
        { label: "Happiest & saddest places", to: "/happiest-places" },
        { label: "Thinking of moving? (unofficial)", to: "/move-compare" },
      ]),
      ...under("Releases & alerts", [
        { label: "Official releases & calendar", to: "/calendar" },
        { label: "Daily statement", to: "/daily" },
        reg("National alerts", "National alerts"),
        reg("Weather & warnings", "Weather"),
        { label: "Emergency preparedness", to: "/preparedness" },
      ]),
      ...under("Explainers", [
        {
          label: "National debt explained",
          to: "/explained/$metricId",
          metricId: "uk-national-debt",
        },
        { label: "Inflation explained", to: "/explained/$metricId", metricId: "uk-cpi" },
        {
          label: "Unemployment explained",
          to: "/explained/$metricId",
          metricId: "uk-unemployment",
        },
      ]),
      ...under("Games", [
        { label: "Games & leaderboards", to: "/games" },
        { label: "Daily 5 challenge", to: "/games/daily" },
      ]),
    ],
  },
  {
    id: "live",
    name: "Live",
    blurb: "The broadcast and every LIVE section",
    items: [
      { label: "Watch UKStats LIVE — main broadcast", to: "/broadcast" },
      { label: "LIVE hub — all sections", to: "/live" },
      ...under("Sections", [
        { label: "Energy LIVE — electricity grid", to: "/live/energy" },
        { label: "Energy prices & bills history", to: "/live/energy/prices" },
        ...LIVE_NAMES.map((n) => ({
          label: `${n} LIVE`,
          to: "/live/$section",
          section: n.toLowerCase(),
        })),
      ]),
      // Each section page has its own full-screen button, so only the two main screens are listed here.
      ...under("Full screen", [
        { label: "Globe broadcast — full screen", to: "/globe/broadcast" },
        { label: "Energy broadcast — full screen", to: "/live/energy/watch" },
      ]),
    ],
  },
  {
    id: "world",
    name: "World",
    blurb: "The globe, world rankings and country comparisons",
    items: [
      { label: "Interactive globe — travel advice & news", to: "/globe" },
      { label: "World rankings", to: "/world" },
      { label: "Country registers", to: "/countries" },
      { label: "Compare countries", to: "/compare-countries" },
      { label: "World comparisons", to: "/world-compare" },
      { label: "Rest of the world", to: "/global" },
      { label: "Gold reserves", to: "/gold" },
    ],
  },
  {
    id: "investigations",
    name: "Investigations",
    blurb: "Official records, inquiries and figures nobody publishes",
    items: [
      { label: "Small boats since 2018", to: "/small-boats" },
      { label: "Grooming gangs inquiry", to: "/grooming-gangs-inquiry" },
      {
        label: "Sexual offence convictions by nationality",
        to: "/sexual-offence-convictions-by-nationality",
      },
      { label: "Scandals — official records", to: "/scandals" },
      { label: "Figures not published — who to ask", to: "/not-published" },
      { label: "Citizen journalists", to: "/citizen-journalists" },
    ],
  },
  {
    id: "business",
    name: "For Business",
    blurb: "Licensing, data feed, reports, sponsorship and branded streams",
    items: [
      ...under("Organisations", [
        paid("Licensing for organisations — request a quote", "/licensing"),
        paid("Data feed — Free, Personal, Professional & Team", "/api-docs"),
        paid("Bespoke work — day rate, retainer and paid pilot", "/bespoke"),
        paid("Daily PDF reports", "/reports"),
      ]),
      ...under("Advertise", [
        paid("Advertise & sponsor UKStats", "/advertise"),
        paid("Sponsors & founder's ventures", "/sponsors"),
        { label: "Business directory", to: "/business-directory" },
      ]),
      ...under("Your own brand", [
        paid("Rent UKStats — branded stream, widgets, dashboard & data feed", "/rent"),
        paid("Free widgets — embed figures", "/embed"),
        paid("Widget builder", "/widget"),
      ]),
      ...under("Get in touch", [{ label: "Business enquiries", to: "/contact" }]),
    ],
  },
  {
    id: "about",
    name: "About UKStats",
    blurb: "Who we are, standards, sources and your account",
    items: [
      { label: "About UKStats", to: "/about" },
      { label: "Editorial standards & corrections", to: "/editorial-standards" },
      { label: "How UKStats is funded", to: "/business-model" },
      { label: "Official sources", to: "/sources" },
      { label: "Source availability", to: "/status" },
      { label: "Press kit", to: "/press" },
      { label: "Media coverage", to: "/coverage" },
      { label: "Support UKStats", to: "/support" },
      { label: "Contact", to: "/contact" },
      ...(CHAT_ENABLED ? [{ label: "Live chat", to: "/chat" }] : []),
      ...under("Your account", [
        { label: "Sign in", to: "/auth" },
        mine("My profile & settings", "/profile"),
        mine("My pages", "/my-pages"),
        mine("Create a live page", "/create"),
        mine("Connect your socials", "/connections"),
        mine("Sponsor dashboard", "/sponsor-dashboard"),
      ]),
      ...under("Legal", [
        { label: "Privacy policy", to: "/privacy" },
        { label: "Cookies", to: "/cookies" },
        { label: "Terms & legal", to: "/terms" },
        { label: "Founder's Dedication", to: "/restore-britain" },
      ]),
    ],
  },
];

/** The same list for the site header menu and page search: account pages are added there only once a visitor is signed in. */
export const PUBLIC_NAV: V2NavGroup[] = V2_NAV.map((g) => ({
  ...g,
  items: g.items.filter((i) => !i.account && i.to !== "/auth"),
}));

/** A group's entries split at each sub-heading, for menus that lay a group out in blocks. */
export function navBlocks(items: V2NavItem[]): { sub: string | undefined; items: V2NavItem[] }[] {
  const out: { sub: string | undefined; items: V2NavItem[] }[] = [];
  for (const it of items) {
    const last = out.at(-1);
    if (last && last.sub === it.sub) last.items.push(it);
    else out.push({ sub: it.sub, items: [it] });
  }
  return out;
}

const pick = (labels: Record<string, string>): V2NavItem[] =>
  Object.entries(labels).map(([to, label]) => ({ label, to }));
/** Footer: four short columns of pages that are all in the menu above. Legal links and the Founder's Dedication sit on the footer's bottom line. */
export const FOOTER_COLUMNS: { name: string; links: V2NavItem[] }[] = [
  {
    name: "Data",
    links: pick({
      "/register": "All UK statistics",
      "/home": "Statistics dashboard",
      "/maps": "Maps",
      "/regions": "UK regions",
      "/calendar": "Release calendar",
      "/daily": "Daily statement",
      "/world": "World rankings",
      "/countries": "Country registers",
      "/globe": "Interactive globe",
      "/games": "Games",
    }),
  },
  {
    name: "Live & investigations",
    links: pick({
      "/broadcast": "Watch UKStats LIVE",
      "/live": "LIVE hub — all sections",
      "/live/energy": "Energy LIVE",
      "/live/energy/prices": "Energy prices & bills",
      "/small-boats": "Small boats since 2018",
      "/grooming-gangs-inquiry": "Grooming gangs inquiry",
      "/sexual-offence-convictions-by-nationality": "Convictions by nationality",
      "/scandals": "Scandals — official records",
      "/not-published": "Figures not published",
    }),
  },
  {
    name: "For organisations",
    links: pick({
      "/licensing": "Licensing",
      "/api-docs": "Data feed",
      "/bespoke": "Bespoke work",
      "/reports": "Daily PDF reports",
      "/rent": "Rent UKStats for your brand",
      "/advertise": "Sponsor UKStats",
      "/sponsors": "Our sponsors",
      "/business-directory": "Business directory",
      "/embed": "Free widgets",
      "/widget": "Widget builder",
    }),
  },
  {
    name: "About & trust",
    links: pick({
      "/about": "About UKStats",
      "/editorial-standards": "Editorial standards",
      "/business-model": "How UKStats is funded",
      "/sources": "Official sources",
      "/status": "Source availability",
      "/press": "Press kit",
      "/coverage": "Media coverage",
      "/support": "Support UKStats",
      "/contact": "Contact",
    }),
  },
];
