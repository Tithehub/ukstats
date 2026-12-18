import { z } from "zod";
import { isReportSubscriptionPrice, subActive, type ReportSub } from "./reports";
import { isPaidStatus, planFromPriceId } from "./sponsor-plans";
import type { ReconciliationEvent, ReconciliationStore } from "./payment-reconciliation-candidate";

const epoch = z.number().int().nonnegative().max(8640000000000).nullish();
const subscription = z.object({
  id: z.string().min(1),
  livemode: z.boolean(),
  customer: z.string().min(1),
  status: z.enum([
    "active",
    "trialing",
    "past_due",
    "canceled",
    "unpaid",
    "incomplete",
    "incomplete_expired",
    "paused",
  ]),
  metadata: z.object({
    userId: z.string().min(1),
    kind: z.string().optional(),
    edition: z.enum(["uk", "global"]).optional(),
  }),
  cancel_at_period_end: z.boolean(),
  current_period_start: epoch,
  current_period_end: epoch,
  items: z.object({
    data: z
      .array(
        z.object({
          price: z.object({
            id: z.string().min(1),
            lookup_key: z.string().nullish(),
            metadata: z.object({ lovable_external_id: z.string().optional() }).optional(),
          }),
          current_period_start: epoch,
          current_period_end: epoch,
        }),
      )
      .length(1),
  }),
});

export type CommercialKind = "sponsor" | "report_sub";

export interface CommercialProjection {
  kind: CommercialKind;
  customerId: string;
  priceId: string;
  status: string;
  active: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  edition: ReportSub["edition"] | null;
  sponsorPlan: ReturnType<typeof planFromPriceId>;
}

export interface CommercialStore {
  begin: ReconciliationStore["begin"];
  apply(
    event: ReconciliationEvent,
    generation: string,
    userId: string,
    projection: CommercialProjection,
  ): Promise<boolean>;
}

const iso = (seconds: number | null | undefined) =>
  seconds == null ? null : new Date(seconds * 1000).toISOString();

/** Candidate only. Retrieve from the verified event's own environment, never its embedded snapshot. */
export async function reconcileCommercialSubscription(
  event: ReconciliationEvent,
  kind: CommercialKind,
  retrieve: (event: ReconciliationEvent) => Promise<unknown>,
  store: CommercialStore,
  now: Date,
): Promise<"applied" | "duplicate"> {
  const generation = await store.begin(event);
  const source = subscription.parse(await retrieve(event));
  if (source.id !== event.subscriptionId || source.livemode !== (event.environment === "live")) {
    throw new Error("Provider subscription identity mismatch");
  }
  const item = source.items.data[0]!;
  const priceId =
    item.price.lookup_key || item.price.metadata?.lovable_external_id || item.price.id;
  const periodStart = iso(item.current_period_start ?? source.current_period_start);
  const periodEnd = iso(item.current_period_end ?? source.current_period_end);
  const edition = source.metadata.edition ?? null;
  const sponsorPlan = kind === "sponsor" ? planFromPriceId(priceId) : null;
  if (
    (kind === "report_sub" &&
      (source.metadata.kind !== kind ||
        !edition ||
        !isReportSubscriptionPrice(priceId, edition))) ||
    (kind === "sponsor" &&
      (!sponsorPlan || source.metadata.kind === "rent" || source.metadata.kind === "report_sub"))
  ) {
    throw new Error("Commercial subscription kind mismatch");
  }
  const active =
    kind === "sponsor"
      ? isPaidStatus(source.status)
      : subActive(
          {
            edition: edition!,
            status: source.status,
            current_period_start: periodStart,
            current_period_end: periodEnd,
          },
          now,
        );
  const applied = await store.apply(event, generation, source.metadata.userId, {
    kind,
    customerId: source.customer,
    priceId,
    status: source.status,
    active,
    periodStart,
    periodEnd,
    cancelAtPeriodEnd: source.cancel_at_period_end,
    edition: kind === "report_sub" ? edition : null,
    sponsorPlan,
  });
  return applied ? "applied" : "duplicate";
}
