import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { ACCESS_PAGES } from "@/lib/agent-buying";
import { readPaymentsEnvironment } from "@/lib/payments-env";
import { reportPlanLabel, subActive, type ReportSub } from "@/lib/reports";
import { SITES } from "@/lib/site-host";
import type { Database } from "@/integrations/supabase/types";

/**
 * What the signed-in buyer has bought. The caller proves who they are with the buyer's own UKStats sign-in
 * (Authorization: Bearer); every read runs as that buyer, so nobody else's purchases can be returned.
 */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization",
  "Cache-Control": "private, no-store",
};
const json = (body: object, status = 200) => Response.json(body, { status, headers: CORS });
const refuse = () =>
  json(
    {
      ok: false,
      error: "sign_in_required",
      message:
        "Send the buyer's UKStats sign-in as Authorization: Bearer. Without it, the buyer can see their purchases on the pages listed.",
      pages: Object.fromEntries(
        Object.entries(ACCESS_PAGES).map(([k, p]) => [k, `${SITES.uk.origin}${p}`]),
      ),
    },
    401,
  );

export const Route = createFileRoute("/api/public/v1/purchases")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
      GET: async ({ request }) => {
        const auth = request.headers.get("authorization") ?? "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
        if (token.split(".").length !== 3) return refuse();
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const sb = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            headers: { Authorization: `Bearer ${token}` },
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
        });
        const { data: who, error } = await sb.auth.getClaims(token);
        const userId = who?.claims?.sub;
        if (error || !userId) return refuse();
        const env = readPaymentsEnvironment();
        if (!env) return json({ ok: false, error: "payments_off" }, 503);
        const [purchases, subs, sponsors, stream] = await Promise.all([
          sb
            .from("report_purchases")
            .select("report_date")
            .eq("user_id", userId)
            .eq("environment", env)
            .order("report_date", { ascending: false })
            .limit(400),
          sb
            .from("report_subscriptions")
            .select(
              "edition,status,current_period_start,current_period_end,price_id,cancel_at_period_end",
            )
            .eq("user_id", userId)
            .eq("environment", env)
            .order("created_at", { ascending: false })
            .limit(50),
          sb
            .from("sponsors")
            .select("name,plan,paid,approved,active,ends_at")
            .eq("user_id", userId)
            .eq("environment", env)
            .limit(50),
          sb
            .from("rent_entitlements")
            .select("active,sub_status,expires_at,cancel_at_period_end")
            .eq("user_id", userId)
            .eq("environment", env)
            .limit(5),
        ]);
        if (purchases.error || subs.error || sponsors.error || stream.error) {
          console.error("purchase status read failed");
          return json(
            { ok: false, error: "unavailable", message: "Purchases could not be read just now." },
            503,
          );
        }
        const now = new Date();
        const at = (p: string) => `${SITES.uk.origin}${p}`;
        return json({
          ok: true,
          mode: env === "live" ? "live" : "test",
          reports: {
            single_days: purchases.data.map((p) => p.report_date),
            subscriptions: subs.data.map((s) => ({
              plan: reportPlanLabel(s.price_id),
              status: s.status,
              gives_access_now: subActive(s as ReportSub, now),
              paid_until: s.current_period_end,
              ends_at_period_end: s.cancel_at_period_end,
            })),
            use_at: at(ACCESS_PAGES.reports),
          },
          sponsorship: {
            lines: sponsors.data.map((s) => ({
              name: s.name,
              plan: s.plan,
              paid: s.paid,
              approved_by_ukstats: s.approved,
              showing: s.paid && s.approved && s.active,
              ends: s.ends_at,
            })),
            use_at: at(ACCESS_PAGES.sponsorship),
          },
          stream: {
            plans: stream.data.map((e) => ({
              active: e.active,
              status: e.sub_status,
              expires: e.expires_at,
              ends_at_period_end: e.cancel_at_period_end,
            })),
            use_at: at(ACCESS_PAGES.stream),
          },
        });
      },
    },
  },
});
