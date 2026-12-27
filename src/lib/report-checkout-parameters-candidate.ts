import { assertReturnUrl } from "./safe-url";
import { isReportPriceId, REPORT_PRICES } from "./reports";

interface VerifiedPrice {
  id: string;
  lookupKey: string;
  currency: string;
  amount: number;
  active: boolean;
  interval: string | null;
  intervalCount: number;
}

/** Candidate report builder; verified price and customer must come from trusted server lookups. */
export function buildReportCheckoutParameters(
  input: { priceId: unknown; date: string; returnUrl: string },
  userId: string,
  customerId: string,
  price: VerifiedPrice,
  today: string,
): Record<string, unknown> {
  if (!isReportPriceId(input.priceId)) throw new Error("Invalid report plan");
  const plan = REPORT_PRICES[input.priceId];
  if (
    !price.active ||
    !price.id ||
    price.lookupKey !== input.priceId ||
    price.currency !== "gbp" ||
    price.amount !== plan.pence ||
    price.interval !== plan.interval ||
    price.intervalCount !== 1 ||
    !userId ||
    !customerId
  ) {
    throw new Error("Report price or customer validation failed");
  }
  const date = new Date(input.date + "T00:00:00Z");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== input.date ||
    (!plan.interval && input.date > today)
  ) {
    throw new Error("Invalid report date");
  }
  const metadata = {
    userId,
    kind: plan.interval ? "report_sub" : "report",
    edition: plan.edition,
    ...(plan.interval ? {} : { reportDate: input.date }),
  };
  return {
    line_items: [{ price: price.id, quantity: 1 }],
    mode: plan.interval ? "subscription" : "payment",
    ui_mode: "embedded_page",
    return_url: assertReturnUrl(input.returnUrl),
    customer: customerId,
    managed_payments: { enabled: true },
    metadata,
    ...(plan.interval
      ? { subscription_data: { metadata } }
      : { payment_intent_data: { description: `${plan.label} — ${input.date}` } }),
  };
}
