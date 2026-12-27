import { createFileRoute } from "@tanstack/react-router";
import { llmsTxt } from "@/lib/ai-discovery";

/** Plain guide for AI assistants: what UKStats is, where the free data is and how things are bought. */
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(llmsTxt(), {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
            "Access-Control-Allow-Origin": "*",
          },
        }),
    },
  },
});
