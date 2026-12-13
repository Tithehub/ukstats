import type { Category } from "@/lib/uk-stats";

/** One place in the V2 menu. Every entry points at a page that already exists; nothing here is a placeholder. */
export interface V2NavItem {
  label: string;
  /** Existing route path. */
  to: string;
  /** Opens the register filtered to this published category. */
  category?: Category;
  /** Opens the published history of this figure. */
  metricId?: string;
  /** Opens this LIVE section. */
  section?: string;
}
export interface V2NavGroup { id: string; name: string; items: V2NavItem[] }

const reg = (label: string, category: Category): V2NavItem => ({ label, to: "/register", category });

export const V2_NAV: V2NavGroup[] = [
  { id: "overview", name: "Overview", items: [
    { label: "Statistics dashboard", to: "/home" },
    { label: "All UK statistics", to: "/register" },
    { label: "Latest releases & calendar", to: "/calendar" },
    { label: "Daily statement", to: "/daily" },
    { label: "Compare figures", to: "/compare" },
    { label: "Official sources", to: "/sources" },
    { label: "Source availability", to: "/status" },
  ] },
  { id: "economy", name: "Economy", items: [
    reg("Public finances, GDP & jobs", "Finance"),
    reg("Inflation & cost of living", "Cost of living"),
    { label: "National debt history", to: "/history/$metricId", metricId: "uk-national-debt" },
    { label: "Tax vs welfare", to: "/tax-vs-welfare" },
    { label: "Public & council spending", to: "/spending" },
    { label: "Foreign aid", to: "/foreign-aid" },
    { label: "Gold reserves", to: "/gold" },
  ] },
  { id: "live", name: "LIVE sections", items: [
    { label: "LIVE hub — all sections", to: "/live" },
    ...["Economy", "Population", "Property", "Weather", "Transport", "Employment", "Healthcare", "Environment", "Government"].map((n) => ({ label: `${n} LIVE`, to: "/live/$section", section: n.toLowerCase() })),
  ] },
  { id: "energy", name: "Energy", items: [
    { label: "Live electricity grid", to: "/live/energy" },
    { label: "Energy prices & bills history", to: "/live/energy/prices" },
  ] },
  { id: "population", name: "Population", items: [
    reg("Population & migration", "Population & migration"),
    reg("Visas & lawful routes", "Immigration"),
    reg("Irregular immigration & cost", "Irregular immigration & cost"),
    { label: "Small boats since 2018", to: "/small-boats" },
  ] },
  { id: "housing", name: "Housing", items: [
    reg("Housing figures", "Housing"),
    { label: "House price history", to: "/history/$metricId", metricId: "uk-house-prices" },
    { label: "Thinking of moving? (unofficial)", to: "/move-compare" },
  ] },
  { id: "society", name: "Society", items: [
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
    { label: "Citizen journalists", to: "/citizen-journalists" },
    { label: "Online speech", to: "/online-speech" },
    { label: "Emergency preparedness", to: "/preparedness" },
  ] },
  { id: "environment", name: "Environment", items: [
    reg("Weather", "Weather"),
    reg("National alerts", "National alerts"),
    { label: "Maps", to: "/maps" },
    { label: "UK regions", to: "/regions" },
  ] },
  { id: "global", name: "Global", items: [
    { label: "Interactive globe", to: "/globe" },
    { label: "World rankings", to: "/world" },
    { label: "Country registers", to: "/countries" },
    { label: "Compare countries", to: "/compare-countries" },
    { label: "World comparisons", to: "/world-compare" },
    { label: "Rest of the world", to: "/global" },
  ] },
  { id: "play", name: "Play", items: [
    { label: "Games & leaderboards", to: "/games" },
    { label: "Daily 5 challenge", to: "/games/daily" },
  ] },
  { id: "dashboards", name: "Custom dashboards", items: [
    { label: "Create a live page", to: "/create" },
    { label: "My pages", to: "/my-pages" },
    { label: "Widget builder", to: "/widget" },
  ] },
  { id: "broadcast", name: "Broadcast", items: [
    { label: "UKStats Live (24/7 stream)", to: "/live" },
    { label: "Globe broadcast — full screen", to: "/globe/broadcast" },
    { label: "Energy broadcast — full screen", to: "/live/energy/broadcast" },
  ] },
  { id: "business", name: "Business", items: [
    { label: "Sponsor UKStats", to: "/advertise" },
    { label: "Our sponsors", to: "/sponsors" },
    { label: "Daily PDF reports", to: "/reports" },
    { label: "Widgets — embed figures", to: "/embed" },
    { label: "Data API", to: "/api-docs" },
    { label: "Rent UKStats (your brand)", to: "/rent" },
    { label: "Business directory", to: "/business-directory" },
    { label: "Press kit", to: "/press" },
    { label: "Media coverage", to: "/coverage" },
  ] },
  { id: "account", name: "Account", items: [
    { label: "Sign in", to: "/auth" },
    { label: "My profile & settings", to: "/profile" },
    { label: "Sponsor dashboard", to: "/sponsor-dashboard" },
    { label: "Connect your socials", to: "/connections" },
  ] },
  { id: "about", name: "About & legal", items: [
    { label: "About UKStats", to: "/about" },
    { label: "Contact", to: "/contact" },
    { label: "Support UKStats", to: "/support" },
    { label: "Privacy policy", to: "/privacy" },
    { label: "Terms & legal", to: "/terms" },
    { label: "Founder's Dedication", to: "/restore-britain" },
  ] },
];
