import { monthlyIncomePence } from "@/lib/products";

export interface CommercialSubscription {
  price_id: string;
  status: string;
  cancel_at_period_end: boolean | null;
}

export function summarizeSubscriptions(all: readonly CommercialSubscription[]) {
  const active = all.filter((s) => s.status === "active");
  const trials = all.filter((s) => s.status === "trialing");
  const overdue = all.filter((s) => s.status === "past_due");
  const value = (rows: readonly CommercialSubscription[]) =>
    monthlyIncomePence(rows.map((s) => s.price_id));
  return {
    active: active.length,
    cancelling: active.filter((s) => s.cancel_at_period_end).length,
    ended: all.length - active.length - trials.length - overdue.length,
    trialing: trials.length,
    trialMonthlyPence: value(trials),
    overdue: overdue.length,
    overdueMonthlyPence: value(overdue),
    monthlyPence: value(active),
    unknownPlans: active.filter((s) => value([s]) === 0).length,
  };
}
