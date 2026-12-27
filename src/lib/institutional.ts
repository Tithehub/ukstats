// Institutional offers. Every price is read from the prices the site already charges (rent-pricing.ts,
// products.ts); anything without an approved price says "Price on application" rather than a number.
import { gbp, NO_SPONSOR_BOX_PENCE, PRODUCT_PRICES, SUBDOMAIN_PENCE } from "@/lib/rent-pricing";
import { SPONSOR_POUNDS } from "@/lib/products";

export const ON_APPLICATION = "Price on application";
const per = (pence: number) => `${gbp(pence)}/month`;

export interface Tier {
  id: string;
  name: string;
  price: string;
  for: string;
  points: string[];
}

/** Branded, sourced, auditable output for organisations. Quoted by hand; never bought online from this page. */
export const LICENCE_TIERS: Tier[] = [
  {
    id: "starter",
    name: "Starter",
    price: `from ${per(PRODUCT_PRICES.stream.pence)}`,
    for: "One team, one screen or one website",
    points: [
      `A branded screen or stream from ${per(PRODUCT_PRICES.stream.pence)}, or branded widgets at ${per(PRODUCT_PRICES.widgets.pence)}`,
      "One country included",
      "Source, reference period and publication date on every figure",
    ],
  },
  {
    id: "organisation",
    name: "Organisation",
    price: `from ${per(PRODUCT_PRICES.dashboard.pence)}`,
    for: "Newsrooms, councils and analyst teams",
    points: [
      `A hosted page of the figures you choose under your brand (${per(PRODUCT_PRICES.dashboard.pence)}); your own web address +${per(SUBDOMAIN_PENCE)}`,
      `Data feed from ${per(PRODUCT_PRICES.api_small.pence)} for your own tools`,
      `Stream without the UKStats sponsor box +${per(NO_SPONSOR_BOX_PENCE)}`,
      "Published history where the publisher provides it",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: ON_APPLICATION,
    for: "Groups, agencies and redistributors",
    points: [
      "Several brands, countries or outputs under one agreement",
      "Written licence to redistribute, where the original publisher's terms allow it",
      "A named contact and agreed support terms",
    ],
  },
];

/** Data feed tiers. The open feed stays free and needs no key; paid tiers are set up by hand after a request. */
export const API_TIERS: Tier[] = [
  {
    id: "free",
    name: "Free",
    price: "£0",
    for: "Personal, educational and non-commercial use",
    points: [
      "No key and no sign-up",
      "JSON and CSV, answers refreshed every five minutes",
      "Fair use only; credit the original publisher and “via UKStats (ukstats.co.uk)”",
    ],
  },
  {
    id: "developer",
    name: "Developer",
    price: per(PRODUCT_PRICES.api_small.pence),
    for: "Products, apps and internal tools",
    points: [
      PRODUCT_PRICES.api_small.label,
      "Commercial use inside your own product",
      "Only sources whose terms allow commercial use are included",
    ],
  },
  {
    id: "commercial",
    name: "Commercial",
    price: `from ${per(PRODUCT_PRICES.api_large.pence)} · redistribution ${ON_APPLICATION.toLowerCase()}`,
    for: "Publishers, platforms and resellers",
    points: [
      PRODUCT_PRICES.api_large.label,
      "Written redistribution licence, where the original publisher's terms allow it",
      "Priority support and agreed service terms",
    ],
  },
];

/** Fixed sponsor places at the prices on sale today: what they bring in a month if every one is sold. */
export function sponsorCeiling(countries: number) {
  const title = SPONSOR_POUNDS.sponsor_network_title_monthly;
  const network = SPONSOR_POUNDS.sponsor_network_monthly * 10;
  const country = SPONSOR_POUNDS.sponsor_country_monthly * countries;
  return { title, network, country, total: title + network + country };
}
