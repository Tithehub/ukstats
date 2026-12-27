import { createFileRoute } from "@tanstack/react-router";
import { prepareAvailableCheckout } from "@/lib/agent-buying";
import { londonDate } from "@/lib/daily";

/**
 * Prepares a card purchase for a person: answers with the page link they pay on. Open and read-only —
 * it takes no payment, creates nothing and stores nothing; the buyer signs in and pays through the normal checkout.
 * A dated report gets a link only when that day's report exists.
 */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};
const reply = async (input: { option?: unknown; date?: unknown }) => {
  const { dailyReportBuilt } = await import("@/lib/report-availability.server");
  const r = await prepareAvailableCheckout(input, londonDate(), dailyReportBuilt);
  return Response.json(r.body, { status: r.status, headers: CORS });
};

export const Route = createFileRoute("/api/public/v1/checkout")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
      GET: ({ request }) => {
        const q = new URL(request.url).searchParams;
        return reply({ option: q.get("option") ?? undefined, date: q.get("date") ?? undefined });
      },
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
        if (!body || typeof body !== "object" || Array.isArray(body))
          return Response.json(
            { ok: false, error: "bad_request", message: "Send JSON with an option." },
            { status: 400, headers: CORS },
          );
        return reply({ option: body["option"], date: body["date"] });
      },
    },
  },
});
