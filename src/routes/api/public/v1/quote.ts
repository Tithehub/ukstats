import { createFileRoute } from "@tanstack/react-router";
import { quoteKindFor } from "@/lib/agent-buying";
import { PRODUCTS } from "@/lib/products";
import { parseQuoteRequest } from "@/lib/quote";

/**
 * Takes a quote request from software on a person's behalf. Same rules, limits and inbox as the form on the
 * licensing page; it returns nothing about other requests and commits nobody to a price.
 */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};
const json = (body: object, status = 200) => Response.json(body, { status, headers: CORS });

export const Route = createFileRoute("/api/public/v1/quote")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        const raw = await request.text();
        if (raw.length > 8000) return json({ ok: false, error: "too_long" }, 413);
        let body: Record<string, unknown> | null = null;
        try {
          const parsed: unknown = JSON.parse(raw);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
            body = parsed as Record<string, unknown>;
        } catch {
          body = null;
        }
        if (!body) return json({ ok: false, error: "bad_request", message: "Send JSON." }, 400);
        const productId = typeof body["product"] === "string" ? body["product"] : "";
        const product = PRODUCTS.find((p) => p.id === productId);
        const parsed = parseQuoteRequest({
          ...body,
          kind: body["kind"] ?? quoteKindFor(productId) ?? undefined,
          option: body["option"] ?? product?.name,
        });
        if (!parsed.ok) return json({ ok: false, error: "invalid", message: parsed.error }, 400);
        const { saveQuoteRequest } = await import("@/lib/quote.server");
        const saved = await saveQuoteRequest(parsed.value, "software, on the person's behalf");
        if (!saved.ok)
          return json(
            { ok: false, error: saved.busy ? "too_many" : "failed", message: saved.error },
            saved.busy ? 429 : 503,
          );
        return json({
          ok: true,
          received: true,
          kind: parsed.value.kind,
          next: "UKStats replies by email to the address given with a written quote. Nothing is charged or agreed until the person accepts it.",
        });
      },
    },
  },
});
