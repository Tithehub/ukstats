import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { monthlyIncomePence } from "@/lib/products";

export interface CommercialSummary {
  at: string;
  accounts: { total: number; last30: number };
  enquiries: { sponsorship: number; sponsorship30: number; contact: number; contact30: number };
  /** Catalogue estimates from live subscription records, not settled payments. */
  subscriptions: {
    active: number;
    cancelling: number;
    ended: number;
    monthlyPence: number;
    unknownPlans: number;
    trialing: number;
    trialMonthlyPence: number;
    overdue: number;
    overdueMonthlyPence: number;
  };
  reports: { subscriptions: number; singlePurchases: number };
  rentedStreams: number;
  listings: Record<string, number>;
}
const PAID = ["active", "trialing", "past_due"];

/** Admin only: commercial position from the site's own confirmed records (live payments only; test payments are left out). */
export const getCommercialSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CommercialSummary | null> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) return null;
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const count = async (
      table: "profiles" | "sponsor_enquiries" | "contact_messages",
      from?: string,
    ) => {
      let q = db.from(table).select("id", { count: "exact", head: true });
      if (from) q = q.gte("created_at", from);
      const result = await q;
      if (result.error || result.count === null) throw new Error("Commercial count unavailable");
      return result.count;
    };
    const [accounts, accounts30, enq, enq30, msg, msg30, subs, rsubs, purchases, rent, sponsors] =
      await Promise.all([
        count("profiles"),
        count("profiles", since),
        count("sponsor_enquiries"),
        count("sponsor_enquiries", since),
        count("contact_messages"),
        count("contact_messages", since),
        db
          .from("subscriptions")
          .select("price_id,status,cancel_at_period_end")
          .eq("environment", "live")
          .limit(1000),
        db
          .from("report_subscriptions")
          .select("price_id,status,cancel_at_period_end")
          .eq("environment", "live")
          .limit(1000),
        db
          .from("report_purchases")
          .select("id", { count: "exact", head: true })
          .eq("environment", "live"),
        db
          .from("rent_entitlements")
          .select("user_id", { count: "exact", head: true })
          .eq("active", true)
          .eq("environment", "live"),
        db
          .from("sponsors")
          .select("kind,active,approved,environment")
          .eq("environment", "live")
          .limit(500),
      ]);
    if ([subs, rsubs, purchases, rent, sponsors].some((result) => result.error))
      throw new Error("Commercial records unavailable");
    if (purchases.count === null || rent.count === null)
      throw new Error("Commercial count unavailable");
    if ((subs.data?.length ?? 0) >= 1000 || (rsubs.data?.length ?? 0) >= 1000)
      throw new Error("Commercial subscription results may be incomplete");
    if ((sponsors.data?.length ?? 0) >= 500)
      throw new Error("Commercial sponsor results may be incomplete");
    const all = [...(subs.data ?? []), ...(rsubs.data ?? [])];
    const live = all.filter((s) => s.status === "active");
    const trials = all.filter((s) => s.status === "trialing");
    const overdue = all.filter((s) => s.status === "past_due");
    const listings: Record<string, number> = {};
    for (const s of sponsors.data ?? [])
      if (s.active && s.approved) listings[s.kind] = (listings[s.kind] ?? 0) + 1;
    return {
      at: new Date().toISOString(),
      accounts: { total: accounts, last30: accounts30 },
      enquiries: { sponsorship: enq, sponsorship30: enq30, contact: msg, contact30: msg30 },
      subscriptions: {
        active: live.length,
        cancelling: live.filter((s) => s.cancel_at_period_end).length,
        ended: all.filter((s) => !PAID.includes(s.status)).length,
        trialing: trials.length,
        trialMonthlyPence: monthlyIncomePence(trials.map((s) => s.price_id)),
        overdue: overdue.length,
        overdueMonthlyPence: monthlyIncomePence(overdue.map((s) => s.price_id)),
        monthlyPence: monthlyIncomePence(live.map((s) => s.price_id)),
        unknownPlans: live.filter((s) => monthlyIncomePence([s.price_id]) === 0).length,
      },
      reports: {
        subscriptions: (rsubs.data ?? []).filter((s) => PAID.includes(s.status)).length,
        singlePurchases: purchases.count ?? 0,
      },
      rentedStreams: rent.count ?? 0,
      listings,
    };
  });

export const commercialQuery = queryOptions({
  queryKey: ["admin", "commercial"],
  queryFn: () => getCommercialSummary(),
  staleTime: 60_000,
});
