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

/** The six categories of the home-page control centre, in order. The Founder's Dedication stays last. */
export const V2_NAV: V2NavGroup[] = [
  {
    id: "explore",
    name: "Explore",
    blurb: "UK and world statistics, history and comparisons",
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
        { label: "Gold reserves", to: "/gold" },
      ]),
      ...under("People & housing", [
        reg("Population & migration", "Population & migration"),
        reg("Visas & lawful routes", "Immigration"),
        reg("Irregular immigration & cost", "Irregular immigration & cost"),
        { label: "Small boats since 2018", to: "/small-boats" },
        reg("Housing figures", "Housing"),
        { label: "House price history", to: "/history/$metricId", metricId: "uk-house-prices" },
        { label: "Thinking of moving? (unofficial)", to: "/move-compare" },
      ]),
      ...under("Society", [
        reg("Crime", "Crime"),
        { label: "City crime rankings", to: "/safest-places" },
        reg("NHS & doctors", "NHS & doctors"),
        { label: "Education — schools & universities", to: "/education" },
        { label: "Happiest & saddest places", to: "/happiest-places" },
        reg("Defence & security", "Defence & security"),
        { label: "Polling", to: "/polling" },
        { label: "Political party comparison", to: "/parties" },
        { label: "Governments", to: "/governments" },
        { label: "Politics explained", to: "/politics-explained" },
        { label: "Founding documents", to: "/founding-documents" },
        { label: "Scandals — official records", to: "/scandals" },
        { label: "Grooming gangs inquiry", to: "/grooming-gangs-inquiry" },
        {
          label: "Sexual offence convictions by nationality",
          to: "/sexual-offence-convictions-by-nationality",
        },
        { label: "Figures not published — who to ask", to: "/not-published" },
        { label: "Citizen journalists", to: "/citizen-journalists" },
        { label: "Online speech", to: "/online-speech" },
        { label: "Emergency preparedness", to: "/preparedness" },
      ]),
      ...under("Places", [
        { label: "Maps", to: "/maps" },
        { label: "UK regions", to: "/regions" },
      ]),
      ...under("World", [
        { label: "Interactive globe", to: "/globe" },
        { label: "World rankings", to: "/world" },
        { label: "Country registers", to: "/countries" },
        { label: "Compare countries", to: "/compare-countries" },
        { label: "World comparisons", to: "/world-compare" },
        { label: "Rest of the world", to: "/global" },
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
    ],
  },
  {
    id: "live",
    name: "LIVE Intelligence",
    blurb: "Energy, economy, weather and more, section by section",
    items: [
      { label: "Watch UKStats LIVE — main broadcast", to: "/broadcast" },
      { label: "LIVE hub — all sections", to: "/live" },
      { label: "Energy LIVE — electricity grid", to: "/live/energy" },
      { label: "Energy prices & bills history", to: "/live/energy/prices" },
      ...[
        "Economy",
        "Population",
        "Property",
        "Weather",
        "Transport",
        "Employment",
        "Healthcare",
        "Environment",
        "Government",
      ].map((n) => ({ label: `${n} LIVE`, to: "/live/$section", section: n.toLowerCase() })),
      { label: "Europe LIVE — country registers", to: "/countries" },
      { label: "World LIVE — world rankings", to: "/world" },
      ...under("Full-screen broadcasts", [
        { label: "Globe broadcast — full screen", to: "/globe/broadcast" },
        { label: "Energy broadcast — full screen", to: "/live/energy/watch" },
        ...[
          "Economy",
          "Population",
          "Property",
          "Weather",
          "Transport",
          "Employment",
          "Healthcare",
          "Environment",
          "Government",
        ].map((n) => ({
          label: `${n} broadcast — full screen`,
          to: "/live/$section/watch",
          section: n.toLowerCase(),
        })),
      ]),
    ],
  },
  {
    id: "news",
    name: "News",
    blurb: "Official releases, alerts and warnings",
    items: [
      { label: "Official releases & calendar", to: "/calendar" },
      { label: "Daily statement", to: "/daily" },
      reg("National alerts", "National alerts"),
      reg("Weather & warnings", "Weather"),
      { label: "Travel advice, news & police notices (globe)", to: "/globe" },
      { label: "Media coverage", to: "/coverage" },
    ],
  },
  {
    id: "my",
    name: "My UKStats",
    blurb: "Your pages, games and account",
    items: [
      { label: "My pages", to: "/my-pages" },
      { label: "Create a live page", to: "/create" },
      { label: "Games & leaderboards", to: "/games" },
      { label: "Daily 5 challenge", to: "/games/daily" },
      { label: "My profile & settings", to: "/profile" },
      { label: "Connect your socials", to: "/connections" },
      { label: "Sponsor dashboard", to: "/sponsor-dashboard" },
      { label: "Sign in", to: "/auth" },
    ],
  },
  {
    id: "business",
    name: "For Business",
    blurb: "Advertise, sponsor, rent a branded stream, widgets, data and reports",
    items: [
      paid("Advertise & sponsor UKStats", "/advertise"),
      paid("Sponsors & founder's ventures", "/sponsors"),
      paid("Rent UKStats — branded stream, widgets, dashboard & data feed", "/rent"),
      paid("Licensing for organisations — request a quote", "/licensing"),
      paid("Daily PDF reports", "/reports"),
      paid("Free widgets — embed figures", "/embed"),
      paid("Widget builder", "/widget"),
      paid("Data feed — Free, Personal, Professional & Team", "/api-docs"),
      paid("Bespoke work — day rate, retainer and paid pilot", "/bespoke"),
      { label: "Business directory", to: "/business-directory" },
      { label: "Press kit", to: "/press" },
      { label: "Business enquiries", to: "/contact" },
    ],
  },
  {
    id: "about",
    name: "About UKStats",
    blurb: "Who we are, sources and legal",
    items: [
      { label: "About UKStats", to: "/about" },
      { label: "Contact", to: "/contact" },
      { label: "Editorial standards & corrections", to: "/editorial-standards" },
      { label: "How UKStats is funded", to: "/business-model" },
      { label: "Official sources", to: "/sources" },
      { label: "Source availability", to: "/status" },
      { label: "Support UKStats", to: "/support" },
      { label: "Privacy policy", to: "/privacy" },
      { label: "Cookies", to: "/cookies" },
      { label: "Terms & legal", to: "/terms" },
      { label: "Founder's Dedication", to: "/restore-britain" },
    ],
  },
];
