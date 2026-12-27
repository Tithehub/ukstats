import { createFileRoute } from "@tanstack/react-router";
import { catalogue } from "@/lib/ai-discovery";

/** Open read-only price list: the same prices the sales pages show. Takes no input and returns nothing private. */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, max-age=3600",
};

export const Route = createFileRoute("/api/public/v1/catalogue")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
      GET: () => Response.json(catalogue(), { headers: CORS }),
    },
  },
});
