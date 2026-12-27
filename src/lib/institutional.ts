// The fee model the owner approved on 27 Dec 2026. Every price is typed once: data feed and legacy prices in
// rent-pricing.ts / products.ts / reports.ts, and the yearly guide prices and bespoke ranges here.
import { EXTRA_COUNTRY_PENCE, gbp, PERSONAL_FEED_PENCE, PRODUCT_PRICES } from "@/lib/rent-pricing";
import { INSTITUTIONAL_SPONSOR_POUNDS, PRODUCTS, SPONSOR_POUNDS } from "@/lib/products";

const per = (pence: number) => `${gbp(pence)}/month`;
const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;
const range = (lo: number, hi: number) => `${pounds(lo)}–${pounds(hi)}`;

export interface Tier {
  id: string;
  name: string;
  price: string;
  for: string;
  points: string[];
  /** Short flag above the price, e.g. "Non-commercial use only". */
  flag?: string;
}

/** Yearly guide prices in pounds. "From" prices: the written quote depends on what is agreed. */
export const GUIDE_POUNDS = {
  starter: 1800,
  organisation: 3600,
  enterprise: 12000,
  enterpriseTypicalTop: 25000,
  sponsor: INSTITUTIONAL_SPONSOR_POUNDS,
} as const;

/** Institutional licensing. Quoted by hand; never bought online. */
export const LICENCE_TIERS: Tier[] = [
  {
    id: "starter",
    name: "Starter",
    price: `from ${pounds(GUIDE_POUNDS.starter)}/year`,
    for: "1–3 users",
    points: ["Republishing with attribution", "Priority email support", "Custom alerts"],
  },
  {
    id: "organisation",
    name: "Organisation",
    price: `from ${pounds(GUIDE_POUNDS.organisation)}/year`,
    for: "Up to 10 users",
    points: [
      "Republishing with attribution",
      "Custom alerts",
      "Named account contact",
      "Quarterly review call",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: `from ${pounds(GUIDE_POUNDS.enterprise)}/year`,
    flag: `Quote only · typically ${range(GUIDE_POUNDS.enterprise, GUIDE_POUNDS.enterpriseTypicalTop)}`,
    for: "Groups, agencies and public bodies",
    points: [
      "Bespoke updates",
      "Contractual service level agreement",
      "4–8 analyst hours a month",
      "Custom dashboards and embeds",
      "Procurement-friendly terms",
      "Priority response",
    ],
  },
  {
    id: "sponsor",
    name: "Institutional sponsor",
    price: `from ${pounds(GUIDE_POUNDS.sponsor)}/year`,
    flag: "On application",
    for: "Universities, foundations, trade bodies and larger companies",
    points: [
      "Visible, clearly labelled support",
      "Never placed adjacent to a figure",
      "No editorial influence",
    ],
  },
];

/** Data feed tiers. The open feed stays free and needs no key; paid tiers are set up by hand after a request. */
export const API_TIERS: Tier[] = [
  {
    id: "free",
    name: "Free",
    price: "£0",
    for: "Public, students and hobbyists",
    points: [
      "Rate-limited; no key and no sign-up",
      "Attribution required: the original publisher and “via UKStats (ukstats.co.uk)”",
      "No commercial redistribution",
    ],
  },
  {
    id: "personal",
    name: "Personal",
    price: per(PERSONAL_FEED_PENCE),
    flag: "Non-commercial use only",
    for: "One individual",
    points: ["Single user", "Rate-limited", "Explicitly non-commercial — not a commercial licence"],
  },
  {
    id: "professional",
    name: "Professional",
    price: per(PRODUCT_PRICES.api_small.pence),
    flag: "First commercial tier",
    for: "Independent journalists, researchers and freelancers",
    points: [
      "Commercial use permitted",
      "Single user",
      "Higher rate limits",
      "Priority email support",
    ],
  },
  {
    id: "team",
    name: "Team",
    price: per(PRODUCT_PRICES.api_large.pence),
    flag: "Commercial",
    for: "Small teams of up to 5 users",
    points: ["Commercial use", "Higher rate limits", "Shared invoicing", "Named contact"],
  },
];

/** Bespoke work, priced as ranges and agreed in writing before any work starts. */
export const BESPOKE: { id: string; name: string; price: string; what: string }[] = [
  {
    id: "day",
    name: "Bespoke day rate",
    price: `${range(750, 1200)}/day`,
    what: "A defined piece of work on official figures: a briefing, a data pull or a custom page, with every figure sourced and dated.",
  },
  {
    id: "retainer",
    name: "Bespoke retainer",
    price: `${range(1500, 3000)}/month`,
    what: "A defined block of analyst hours each month (for example 4–6 hours), plus priority updates and custom alerts.",
  },
  {
    id: "pilot",
    name: "Paid pilot",
    price: `${range(2500, 5000)} for a six-month pilot`,
    what: "A defined deliverable: data feed access, a monthly bespoke briefing and a named contact.",
  },
];

export const LEGACY_LABEL = "Small-scale and legacy options — not the institutional price";
const priceOf = (id: string) => PRODUCTS.find((p) => p.id === id)?.price ?? "";

/** The older small payments, kept on sale and always shown below the institutional tiers. */
export const LEGACY_OPTIONS: {
  name: string;
  price: string;
  to: "/reports" | "/rent" | "/advertise";
}[] = [
  { name: "Daily PDF reports", price: priceOf("reports"), to: "/reports" },
  {
    name: "White-label “Rent UKStats” stream",
    price: `${priceOf("stream")}, +${per(EXTRA_COUNTRY_PENCE)} per extra country`,
    to: "/rent",
  },
  { name: "Supporter", price: `${pounds(SPONSOR_POUNDS.supporter_yearly)}/year`, to: "/advertise" },
  { name: "Sponsor", price: `${pounds(SPONSOR_POUNDS.sponsor_yearly)}/year`, to: "/advertise" },
];

export const CEILING_LABEL =
  "Theoretical ceiling if every currently-offered slot sold at list price. This is not income and not a forecast.";
export const NETWORK_PLACES = 10;

/** Fixed sponsor places at list price: places × price for each kind, and their sum, in pounds a month. */
export function sponsorCeiling(countries: number) {
  const title = SPONSOR_POUNDS.sponsor_network_title_monthly;
  const network = SPONSOR_POUNDS.sponsor_network_monthly * NETWORK_PLACES;
  const country = SPONSOR_POUNDS.sponsor_country_monthly * countries;
  return { title, network, country, total: title + network + country };
}
