import { fundingPaymentError } from "./funding-policy";
import { rentLineItems, RENT_PRICE, type RentPlan } from "./rent-checkout";
import {
  AI_PRESENTER_PENCE,
  EXTRA_COUNTRY_PENCE,
  NO_SPONSOR_BOX_PENCE,
  PRODUCT_PRICES,
  WHOLE_PACKAGE_PENCE,
} from "./rent-pricing";
import { assertReturnUrl } from "./safe-url";
import { isPaidStatus, SPONSOR_PRICE_IDS } from "./sponsor-plans";

type Environment = "live" | "sandbox";

interface Price {
  id: string;
  lookupKey: string;
  currency: string;
  amount: number;
  active: boolean;
  interval: string;
  intervalCount: number;
}

interface TrustedAccount {
  userId: string;
  customerId: string;
  customerOwner: string;
  environment: Environment;
  customerEnvironment: Environment;
  existingStatus: string | null;
}

const sponsorAmounts: Record<string, number> = {
  supporter_monthly: 500,
  supporter_yearly: 5000,
  sponsor_monthly: 1000,
  sponsor_yearly: 10000,
  sponsor_network_title_monthly: 29900,
  sponsor_network_monthly: 9900,
  sponsor_country_monthly: 4900,
};

const rentAmounts: Record<string, number> = {
  [RENT_PRICE.base]: PRODUCT_PRICES.stream.pence,
  [RENT_PRICE.extraCountry]: EXTRA_COUNTRY_PENCE,
  [RENT_PRICE.allCountries]: WHOLE_PACKAGE_PENCE,
  [RENT_PRICE.ai]: AI_PRESENTER_PENCE,
  [RENT_PRICE.noBox]: NO_SPONSOR_BOX_PENCE,
};

function authorize(account: TrustedAccount) {
  if (
    !account.userId ||
    !account.customerId ||
    account.customerOwner !== account.userId ||
    account.customerEnvironment !== account.environment
  ) {
    throw new Error("Checkout customer identity mismatch");
  }
  if (account.existingStatus && isPaidStatus(account.existingStatus)) {
    throw new Error("Existing subscription requires billing management");
  }
}

function verifiedPrice(price: Price | undefined, key: string, amount: number, interval: string) {
  if (
    !price?.id ||
    !price.active ||
    price.lookupKey !== key ||
    price.currency !== "gbp" ||
    price.amount !== amount ||
    price.interval !== interval ||
    price.intervalCount !== 1
  ) {
    throw new Error("Unverified commercial price");
  }
  return price.id;
}

/** Validate the provider catalogue before resolving a customer or creating a session. */
export function verifySponsorCheckoutPrice(priceId: string, price: Price): void {
  if (!(SPONSOR_PRICE_IDS as readonly string[]).includes(priceId)) {
    throw new Error("Invalid sponsorship plan");
  }
  verifiedPrice(
    price,
    priceId,
    sponsorAmounts[priceId]!,
    priceId.endsWith("_yearly") ? "year" : "month",
  );
}

export function verifyRentCheckoutPrices(plan: RentPlan, prices: readonly Price[]) {
  return rentLineItems(plan).map((item) => {
    const matches = prices.filter((price) => price.lookupKey === item.price);
    if (matches.length !== 1) throw new Error("Ambiguous rented stream price");
    return {
      price: verifiedPrice(matches[0], item.price, rentAmounts[item.price]!, "month"),
      quantity: item.quantity,
    };
  });
}

/** Account and price data must originate from trusted server lookups. */
export function buildSponsorParameters(
  priceId: string,
  returnUrl: string,
  account: TrustedAccount,
  price: Price,
): Record<string, unknown> {
  if (fundingPaymentError()) throw new Error("Sponsorship payments paused");
  authorize(account);
  verifySponsorCheckoutPrice(priceId, price);
  return {
    line_items: [{ price: price.id, quantity: 1 }],
    mode: "subscription",
    ui_mode: "embedded_page",
    return_url: assertReturnUrl(returnUrl),
    customer: account.customerId,
    managed_payments: { enabled: true },
    metadata: { userId: account.userId, managed_payments: "true" },
    subscription_data: { metadata: { userId: account.userId } },
  };
}

/** Founding discounts require a separate durable allocation, never a client flag. */
export function buildRentParameters(
  plan: RentPlan,
  returnUrl: string,
  account: TrustedAccount,
  channel: { ownerId: string; slug: string },
  prices: readonly Price[],
  foundingAllocation: boolean,
): Record<string, unknown> {
  authorize(account);
  if (channel.ownerId !== account.userId || !channel.slug) {
    throw new Error("Saved channel ownership required");
  }
  if (
    !Number.isInteger(plan.countries) ||
    plan.countries < 1 ||
    plan.countries > 300 ||
    typeof plan.allCountries !== "boolean" ||
    typeof plan.ai !== "boolean" ||
    typeof plan.noSponsorBox !== "boolean"
  ) {
    throw new Error("Invalid rented stream plan");
  }
  const line_items = verifyRentCheckoutPrices(plan, prices);
  return {
    line_items,
    mode: "subscription",
    ui_mode: "embedded_page",
    return_url: assertReturnUrl(returnUrl),
    customer: account.customerId,
    managed_payments: { enabled: true },
    ...(foundingAllocation ? { discounts: [{ coupon: "rent_founding_25" }] } : {}),
    metadata: { userId: account.userId, kind: "rent", managed_payments: "true" },
    subscription_data: {
      metadata: { userId: account.userId, kind: "rent", slug: channel.slug },
    },
  };
}
