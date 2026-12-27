import { createFileRoute } from "@tanstack/react-router";
import { openApi } from "@/lib/ai-discovery";

/** Description of the free data feed for software. Takes no input and returns nothing private. */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, max-age=3600",
};

export const Route = createFileRoute("/api/public/v1/openapi.json")({
  server: {
    handlers: {
      OPTIONS: () => new Response(null, { status: 204, headers: CORS }),
      GET: () => Response.json(openApi(), { headers: CORS }),
    },
  },
});
