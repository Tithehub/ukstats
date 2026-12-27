// How software prepares a purchase for a person. Pure: it only names existing products, prices and pages.
// No payment is ever taken here; the buyer signs in and pays on the page the link opens, through the same checkout as everyone else.
import { fundingPaymentError } from "@/lib/funding-policy";
import { PRODUCTS, SPONSOR_POUNDS } from "@/lib/products";
import { QUOTE_KINDS, type QuoteKind } from "@/lib/quote";
import { REPORT_PRICES, type ReportPriceId } from "@/lib/reports";
import { PRODUCT_PRICES } from "@/lib/rent-pricing";
import { SITES } from "@/lib/site-host";

export const FEED = "/api/public/v1";
export const CHECKOUT_PATH = `${FEED}/checkout`;
export const QUOTE_PATH = `${FEED}/quote`;
export const PURCHASES_PATH = `${FEED}/purchases`;

export interface CheckoutOption {
  /** What to send as `option`. */
  id: string;
  /** Product in the price list this option belongs to. */
  product: string;
  label: string;
  pence: number;
  per: "day" | "week" | "month" | "year";
  /** A starting price: the buyer's chosen extras are added on the page. */
  from?: true;
  /** card_payment: the link opens the card form for exactly this option. plan_choice: the buyer picks it on the page. */
  opens: "card_payment" | "plan_choice";
  path: string;
}

const REPORT_PER = {
  report_combined_daily: "day",
  report_combined_weekly: "week",
  report_combined_monthly: "month",
  report_combined_yearly: "year",
} as const satisfies Record<ReportPriceId, CheckoutOption["per"]>;
const SPONSOR_PRODUCT = {
  supporter_monthly: "supporter",
  supporter_yearly: "supporter",
  sponsor_monthly: "sponsor",
  sponsor_yearly: "sponsor",
  sponsor_country_monthly: "country",
  sponsor_network_monthly: "network",
  sponsor_network_title_monthly: "title",
} as const satisfies Record<keyof typeof SPONSOR_POUNDS, string>;
const productName = (id: string) => PRODUCTS.find((p) => p.id === id)?.name ?? id;

/** Every option that has a working card checkout today. Nothing here is new: each is already sold on its page. */
export const CHECKOUT_OPTIONS: CheckoutOption[] = [
  ...(Object.keys(REPORT_PRICES) as ReportPriceId[]).map((id): CheckoutOption => ({
    id,
    product: "reports",
    label: REPORT_PRICES[id].label,
    pence: REPORT_PRICES[id].pence,
    per: REPORT_PER[id],
    opens: "card_payment",
    path: `/reports?buy=${id}`,
  })),
  ...(Object.keys(SPONSOR_POUNDS) as (keyof typeof SPONSOR_POUNDS)[]).map((id): CheckoutOption => ({
    id,
    product: SPONSOR_PRODUCT[id],
    label: `${productName(SPONSOR_PRODUCT[id])} — ${id.endsWith("yearly") ? "yearly" : "monthly"}`,
    pence: SPONSOR_POUNDS[id] * 100,
    per: id.endsWith("yearly") ? "year" : "month",
    opens: "plan_choice",
    path: "/advertise#plans",
  })),
  {
    id: "stream",
    product: "stream",
    label: PRODUCT_PRICES.stream.label,
    pence: PRODUCT_PRICES.stream.pence,
    per: "month",
    from: true,
    opens: "plan_choice",
    path: "/rent",
  },
];

const SPONSOR_CONDITIONS = [
  "Every sponsor line is reviewed by UKStats before it is shown; payment does not guarantee acceptance.",
  "Political parties, campaign groups, gambling and payday lenders are not accepted.",
];
/** A real calendar date written YYYY-MM-DD. Never throws: an impossible month or day is simply not valid. */
export function validDate(d: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const parsed = new Date(`${d}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === d;
}

/** The quote heading a price-list product is filed under, or null when it is bought by card. */
export function quoteKindFor(productId: string): QuoteKind | null {
  const p = PRODUCTS.find((x) => x.id === productId);
  if (!p || p.buy !== "enquiry") return null;
  if (p.id.startsWith("api_")) return "Data feed licence";
  return p.id === "institutional" ? "Institutional licence" : "Bespoke work";
}

const optionRow = (o: CheckoutOption) => ({
  option: o.id,
  product: o.product,
  label: o.label,
  amount: { pence: o.pence, per: o.per, ...(o.from && { from: true as const }) },
});
export const checkoutOptionsFor = (productId: string) =>
  CHECKOUT_OPTIONS.filter((o) => o.product === productId).map(optionRow);

export type Prepared =
  | { status: 200; body: Record<string, unknown> & { ok: true; checkout_url: string } }
  | { status: 400 | 404 | 409 | 503; body: Record<string, unknown> & { ok: false; error: string } };

/** Turns "this buyer wants this option" into the link they pay on. `today` is the London date. */
export function prepareCheckout(
  input: { option?: unknown; date?: unknown },
  today: string,
  origin: string = SITES.uk.origin,
): Prepared {
  const wanted = typeof input.option === "string" ? input.option.trim().slice(0, 80) : "";
  const option = CHECKOUT_OPTIONS.find((o) => o.id === wanted);
  if (!option) {
    const kind = quoteKindFor(wanted);
    if (kind)
      return {
        status: 409,
        body: {
          ok: false,
          error: "quote_only",
          message: `${productName(wanted)} is agreed in writing after a quote; it has no card checkout.`,
          request_quote: { address: `${origin}${QUOTE_PATH}`, kind, product: wanted },
        },
      };
    const choices = checkoutOptionsFor(wanted);
    return choices.length
      ? {
          status: 400,
          body: {
            ok: false,
            error: "choose_option",
            message: "Send one of these as option.",
            options: choices,
          },
        }
      : {
          status: 404,
          body: {
            ok: false,
            error: "unknown_option",
            message: "No such option. These can be paid for by card.",
            options: CHECKOUT_OPTIONS.map(optionRow),
          },
        };
  }
  const paused =
    option.product !== "reports" && option.product !== "stream" ? fundingPaymentError() : null;
  if (paused) return { status: 409, body: { ok: false, error: "paused", message: paused } };
  let path = option.path;
  if (input.date !== undefined && input.date !== null && input.date !== "") {
    if (option.id !== "report_combined_daily")
      return {
        status: 400,
        body: {
          ok: false,
          error: "date_not_allowed",
          message: "Only the one-day report takes a date.",
        },
      };
    if (typeof input.date !== "string" || !validDate(input.date))
      return {
        status: 400,
        body: { ok: false, error: "bad_date", message: "Give the date as YYYY-MM-DD." },
      };
    if (input.date > today)
      return {
        status: 400,
        body: {
          ok: false,
          error: "not_published",
          message: "That report has not been published yet.",
        },
      };
    path += `&date=${input.date}`;
  }
  const card = option.opens === "card_payment";
  return {
    status: 200,
    body: {
      ok: true,
      ...optionRow(option),
      currency: "GBP",
      checkout_url: `${origin}${path}`,
      opens: option.opens,
      payment_taken_here: false,
      buyer_steps: card
        ? "The buyer opens the link, signs in or creates a free account, and pays by card in the form that opens."
        : "The buyer opens the link, signs in or creates a free account, chooses this option on the page and pays by card.",
      conditions:
        option.product === "reports"
          ? [
              "The report is a PDF for the buyer's own use, downloaded from the same page after payment.",
            ]
          : option.product === "stream"
            ? ["Extras the buyer chooses on the page are added to the monthly price shown there."]
            : SPONSOR_CONDITIONS,
      after_payment: {
        status: `${origin}${PURCHASES_PATH}`,
        page: `${origin}${ACCESS_PAGES[option.product === "reports" ? "reports" : option.product === "stream" ? "stream" : "sponsorship"]}`,
      },
    },
  };
}

/**
 * prepareCheckout plus the availability check: a dated one-day report gets a link only when that day's report
 * exists. `isBuilt` reads the report archive; if it cannot be read, no link is given.
 */
export async function prepareAvailableCheckout(
  input: { option?: unknown; date?: unknown },
  today: string,
  isBuilt: (date: string) => Promise<boolean>,
  origin: string = SITES.uk.origin,
): Promise<Prepared> {
  const prepared = prepareCheckout(input, today, origin);
  if (prepared.status !== 200 || typeof input.date !== "string" || !input.date) return prepared;
  if (input.date === today) return prepared;
  let built: boolean;
  try {
    built = await isBuilt(input.date);
  } catch {
    return {
      status: 503,
      body: {
        ok: false,
        error: "unavailable",
        message: "The report archive could not be checked just now. Please try again.",
      },
    };
  }
  return built
    ? prepared
    : {
        status: 409,
        body: {
          ok: false,
          error: "no_report",
          message: "No report was built for that day, so it cannot be bought.",
        },
      };
}

/** Where a signed-in buyer uses what they bought. */
export const ACCESS_PAGES = {
  reports: "/reports",
  sponsorship: "/sponsor-dashboard",
  stream: "/rent/dashboard",
} as const;

export { QUOTE_KINDS };
