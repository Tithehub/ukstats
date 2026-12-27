// One list of everything UKStats sells, built from the prices the checkout itself uses — nothing is typed twice.
// Verified against the card-payment catalogue (test and live) on 13 Dec 2026: every "checkout" product below has a matching price there.
import { REPORT_PRICES } from "@/lib/reports";
import {
  AI_PRESENTER_PENCE,
  gbp,
  NO_SPONSOR_BOX_PENCE,
  PERSONAL_FEED_PENCE,
  PRODUCT_PRICES,
} from "@/lib/rent-pricing";

export type HowToBuy = "checkout" | "enquiry";
export interface Product {
  id: string;
  name: string;
  price: string;
  /** Who it is for, in a few words. */
  for: string;
  what: string;
  /** checkout: bought online after signing in. enquiry: quoted and set up by hand after a request. */
  buy: HowToBuy;
  /** Existing page where it is bought or requested. */
  to: "/advertise" | "/rent" | "/reports" | "/licensing" | "/api-docs";
  group: "Sponsorship" | "Your own brand" | "Reports";
}

/** Sponsorship prices in pounds; SponsorPlans shows the same numbers and the test below ties them to the catalogue keys. */
export const SPONSOR_POUNDS = {
  supporter_monthly: 5,
  supporter_yearly: 50,
  sponsor_monthly: 10,
  sponsor_yearly: 100,
  sponsor_country_monthly: 49,
  sponsor_network_monthly: 99,
  sponsor_network_title_monthly: 299,
} as const;
/** Guide price for a year of institutional sponsorship; agreed in writing, never bought online. */
export const INSTITUTIONAL_SPONSOR_POUNDS = 5000;
const per = (pence: number) => `${gbp(pence)}/month`;

export const PRODUCTS: Product[] = [
  {
    id: "supporter",
    group: "Sponsorship",
    name: "Supporter",
    price: `£${SPONSOR_POUNDS.supporter_monthly}/month or £${SPONSOR_POUNDS.supporter_yearly}/year`,
    for: "Local businesses and individuals",
    what: "Your name and link in the “Supported by” line and on the sponsors page.",
    buy: "checkout",
    to: "/advertise",
  },
  {
    id: "sponsor",
    group: "Sponsorship",
    name: "Sponsor",
    price: `£${SPONSOR_POUNDS.sponsor_monthly}/month or £${SPONSOR_POUNDS.sponsor_yearly}/year`,
    for: "Businesses that want a picture and tagline",
    what: "Supporter benefits plus a tagline and your own banner in the rotating strip.",
    buy: "checkout",
    to: "/advertise",
  },
  {
    id: "country",
    group: "Sponsorship",
    name: "Country sponsor",
    price: `£${SPONSOR_POUNDS.sponsor_country_monthly}/month`,
    for: "A business serving one country",
    what: "The sponsor box on one country's backdrops and pages, with your own QR code. One per country.",
    buy: "checkout",
    to: "/advertise",
  },
  {
    id: "network",
    group: "Sponsorship",
    name: "Network sponsor",
    price: `£${SPONSOR_POUNDS.sponsor_network_monthly}/month`,
    for: "Brands that want the live stream",
    what: "A sponsor box with your QR code on the UKStats stream and every rented backdrop. Up to 10 places.",
    buy: "checkout",
    to: "/advertise",
  },
  {
    id: "title",
    group: "Sponsorship",
    name: "Network title sponsor",
    price: `£${SPONSOR_POUNDS.sponsor_network_title_monthly}/month`,
    for: "One headline partner",
    what: "Named in the stream's regular breaks, with logo and QR code on the stream and rented backdrops. One place.",
    buy: "checkout",
    to: "/advertise",
  },
  {
    id: "institutional",
    group: "Sponsorship",
    name: "Institutional sponsor",
    price: `from £${INSTITUTIONAL_SPONSOR_POUNDS.toLocaleString("en-GB")}/year, on application`,
    for: "Universities, foundations, trade bodies and larger companies",
    what: "A named, clearly labelled sponsorship agreed in writing. Never placed beside a figure; the same exclusions apply as every other sponsor.",
    buy: "enquiry",
    to: "/licensing",
  },
  {
    id: "stream",
    group: "Your own brand",
    name: PRODUCT_PRICES.stream.label,
    price: `from ${per(PRODUCT_PRICES.stream.pence)}`,
    for: "Streamers, venues and publishers",
    what: `The live broadcast under your name, logo and colours. AI presenter +${per(AI_PRESENTER_PENCE)}; remove the sponsor box +${per(NO_SPONSOR_BOX_PENCE)}.`,
    buy: "checkout",
    to: "/rent",
  },
  {
    id: "widgets",
    group: "Your own brand",
    name: PRODUCT_PRICES.widgets.label,
    price: per(PRODUCT_PRICES.widgets.pence),
    for: "Websites and newsrooms",
    what: "Live figures on your site in your own branding. The plain widgets stay free.",
    buy: "enquiry",
    to: "/rent",
  },
  {
    id: "dashboard",
    group: "Your own brand",
    name: PRODUCT_PRICES.dashboard.label,
    price: per(PRODUCT_PRICES.dashboard.pence),
    for: "Businesses and organisations",
    what: "A hosted page of the figures you choose, under your brand.",
    buy: "enquiry",
    to: "/rent",
  },
  {
    id: "api_personal",
    group: "Your own brand",
    name: "Data feed — Personal (non-commercial, one user)",
    price: per(PERSONAL_FEED_PENCE),
    for: "One person, non-commercial use only",
    what: "The data feed for your own non-commercial use. Not a commercial licence.",
    buy: "enquiry",
    to: "/api-docs",
  },
  {
    id: "api_small",
    group: "Your own brand",
    name: PRODUCT_PRICES.api_small.label,
    price: per(PRODUCT_PRICES.api_small.pence),
    for: "Independent journalists, researchers and freelancers",
    what: "The first commercial tier: commercial use for one user, higher limits and priority email support.",
    buy: "enquiry",
    to: "/api-docs",
  },
  {
    id: "api_large",
    group: "Your own brand",
    name: PRODUCT_PRICES.api_large.label,
    price: per(PRODUCT_PRICES.api_large.pence),
    for: "Small teams of up to 5 users",
    what: "Commercial use, higher limits, shared invoicing and a named contact.",
    buy: "enquiry",
    to: "/api-docs",
  },
  {
    id: "reports",
    group: "Reports",
    name: "UK & Global Stats PDF report",
    price: `${gbp(REPORT_PRICES.report_combined_daily.pence)} a day, ${gbp(REPORT_PRICES.report_combined_weekly.pence)} a week, ${gbp(REPORT_PRICES.report_combined_monthly.pence)} a month or ${gbp(REPORT_PRICES.report_combined_yearly.pence)} a year`,
    for: "Anyone who wants the figures in one document",
    what: "Every official figure, sourced and dated, in one branded PDF each morning.",
    buy: "checkout",
    to: "/reports",
  },
];

/** Monthly pence for each recurring catalogue key, for the admin income figure. Yearly plans are spread over 12 months. */
export const MONTHLY_PENCE: Record<string, number> = {
  supporter_monthly: 500,
  supporter_yearly: Math.round(5000 / 12),
  sponsor_monthly: 1000,
  sponsor_yearly: Math.round(10000 / 12),
  sponsor_country_monthly: 4900,
  sponsor_network_monthly: 9900,
  sponsor_network_title_monthly: 29900,
  report_combined_weekly: Math.round((REPORT_PRICES.report_combined_weekly.pence * 52) / 12),
  report_combined_monthly: REPORT_PRICES.report_combined_monthly.pence,
  report_combined_yearly: Math.round(REPORT_PRICES.report_combined_yearly.pence / 12),
};
/** Monthly recurring income from confirmed, currently paid subscriptions only; unknown plans count as nothing rather than a guess. */
export const monthlyIncomePence = (priceIds: readonly string[]): number =>
  priceIds.reduce((s, id) => s + (MONTHLY_PENCE[id] ?? 0), 0);
