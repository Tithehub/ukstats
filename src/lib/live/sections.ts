// The LIVE sections built from figures the register already publishes. Pure.
// A section never creates a figure: it only gathers existing cards, each with its own source, period and release dates.
import type { Category, Metric } from "@/lib/uk-stats";
import type { V2NavItem } from "@/lib/v2-nav";

export interface LiveSection {
  id: string;
  name: string;
  /** One line for the hub and the page's description. */
  summary: string;
  /** What kind of numbers these are, said plainly at the top of the page. */
  kind: string;
  /** Register figures shown, in this order. */
  ids: string[];
  /** Every figure in these register categories is shown too (after `ids`). */
  categories?: Category[];
  /** Political subject matter (parties, voting intention): its broadcast card shows UKStats promotions only, never a sponsor, as on the political pages. */
  noSponsors?: true;
  /** Existing pages that go deeper. */
  links: V2NavItem[];
}

const PUBLISHED =
  "Published official statistics. Each card shows its reference period, publication date and next release — these are not minute-by-minute readings.";
const reg = (label: string, category: Category): V2NavItem => ({
  label,
  to: "/register",
  category,
});
const hist = (label: string, metricId: string): V2NavItem => ({
  label,
  to: "/history/$metricId",
  metricId,
});

export const LIVE_SECTIONS: LiveSection[] = [
  {
    id: "economy",
    name: "Economy",
    summary:
      "GDP, national debt, inflation, tax receipts, welfare spending, unemployment and earnings.",
    kind: PUBLISHED,
    ids: [
      "uk-gdp",
      "uk-national-debt",
      "uk-net-borrowing",
      "uk-debt-gdp",
      "uk-cpi",
      "uk-cpih",
      "uk-total-receipts",
      "uk-welfare-bill",
      "uk-unemployment",
      "uk-average-weekly-earnings",
    ],
    links: [
      hist("National debt history", "uk-national-debt"),
      { label: "Tax vs welfare", to: "/tax-vs-welfare" },
      { label: "Public & council spending", to: "/spending" },
      { label: "Gold reserves", to: "/gold" },
      { label: "Release calendar", to: "/calendar" },
      reg("All cost-of-living figures", "Cost of living"),
    ],
  },
  {
    id: "population",
    name: "Population",
    summary: "Resident population, net migration and long-term immigration and emigration.",
    kind: PUBLISHED,
    ids: ["uk-population", "uk-net-migration", "uk-ltim-immigration", "uk-ltim-emigration"],
    categories: ["Population & migration"],
    links: [
      reg("Visas & lawful routes", "Immigration"),
      { label: "Small boats since 2018", to: "/small-boats" },
      { label: "Maps", to: "/maps" },
      { label: "UK regions", to: "/regions" },
    ],
  },
  {
    id: "property",
    name: "Property",
    summary: "Average house price, rent inflation, council tax and household fuel costs.",
    kind: PUBLISHED,
    ids: [
      "uk-house-prices",
      "uk-cpi-rents",
      "uk-council-tax-rate",
      "uk-council-tax-index",
      "uk-cpi-housing-fuels",
    ],
    links: [
      hist("House price history", "uk-house-prices"),
      { label: "Thinking of moving? (unofficial)", to: "/move-compare" },
      { label: "UK regions", to: "/regions" },
      { label: "Energy prices & bills history", to: "/live/energy/prices" },
    ],
  },
  {
    id: "weather",
    name: "Weather",
    summary: "Met Office warnings in force, today's temperature record and flood warnings.",
    kind: "Current notices from the Met Office and the Environment Agency, plus published temperature records. Each card shows when it was last issued or measured.",
    ids: ["uk-metoffice-warnings", "uk-flood-warnings", "uk-temp-today", "uk-temp-history"],
    categories: ["Weather"],
    links: [
      { label: "Interactive globe — weather layer (model readings)", to: "/globe" },
      reg("National alerts", "National alerts"),
    ],
  },
  {
    id: "transport",
    name: "Transport",
    summary:
      "Official price indices for transport, rail and air fares, road transport and motor fuels.",
    kind: `${PUBLISHED} Flights on the globe come from open aircraft trackers and are labelled as not official.`,
    ids: [
      "uk-cpi-transport",
      "uk-cpi-rail",
      "uk-cpi-air",
      "uk-cpi-road-transport",
      "uk-cpi-motor-fuels",
    ],
    links: [
      { label: "Interactive globe — flights (not official)", to: "/globe" },
      reg("All cost-of-living figures", "Cost of living"),
    ],
  },
  {
    id: "employment",
    name: "Employment",
    summary: "Unemployment, average weekly earnings and work visas granted.",
    kind: PUBLISHED,
    ids: ["uk-unemployment", "uk-average-weekly-earnings", "uk-visas-work", "nhs-vacancies"],
    links: [
      reg("Public finances, GDP & jobs", "Finance"),
      { label: "Release calendar", to: "/calendar" },
    ],
  },
  {
    id: "healthcare",
    name: "Healthcare",
    summary: "NHS waiting lists, emergency care, cancer waits and workforce, with health alerts.",
    kind: `${PUBLISHED} Where a publisher has no feed we can read, the card says "No live feed" and links to the official release.`,
    ids: ["uk-health-alerts"],
    categories: ["NHS & doctors"],
    links: [
      { label: "UK regions", to: "/regions" },
      { label: "Emergency preparedness", to: "/preparedness" },
    ],
  },
  {
    id: "environment",
    name: "Environment",
    summary:
      "Air quality, flood warnings and weather warnings, with the carbon intensity of electricity.",
    kind: "Current readings and notices from official bodies. Each card shows when it was last issued or measured.",
    ids: ["uk-air-quality", "uk-flood-warnings", "uk-metoffice-warnings"],
    links: [
      { label: "Live electricity grid — carbon intensity", to: "/live/energy" },
      { label: "Maps", to: "/maps" },
    ],
  },
  {
    id: "government",
    name: "Government",
    summary:
      "Tax receipts, welfare and defence spending, registered parties, voting intention and the national threat level.",
    kind: PUBLISHED,
    noSponsors: true,
    ids: [
      "uk-total-receipts",
      "uk-welfare-bill",
      "uk-defence-spend",
      "uk-foreign-aid",
      "uk-registered-parties",
      "uk-voting-intention",
      "uk-threat-level",
    ],
    links: [
      { label: "Governments", to: "/governments" },
      { label: "Political party comparison", to: "/parties" },
      { label: "Polling", to: "/polling" },
      { label: "Public & council spending", to: "/spending" },
      { label: "Founding documents", to: "/founding-documents" },
    ],
  },
];

export const liveSection = (id: string): LiveSection | undefined =>
  LIVE_SECTIONS.find((s) => s.id === id);

/** The section's cards: named figures first, then its categories, each once. A figure the register does not carry is left out. */
export function sectionMetrics(section: LiveSection, metrics: Metric[]): Metric[] {
  const byId = new Map(metrics.map((m) => [m.id, m]));
  const out: Metric[] = [],
    seen = new Set<string>();
  const add = (m: Metric | undefined) => {
    if (m && !seen.has(m.id)) {
      seen.add(m.id);
      out.push(m);
    }
  };
  section.ids.forEach((id) => add(byId.get(id)));
  for (const c of section.categories ?? []) metrics.filter((m) => m.category === c).forEach(add);
  return out;
}
/** A section has something to show only when at least one of its figures is actually published. */
export const sectionHasFigures = (section: LiveSection, metrics: Metric[]): boolean =>
  sectionMetrics(section, metrics).some((m) => m.status === "ok" && !!m.value);
