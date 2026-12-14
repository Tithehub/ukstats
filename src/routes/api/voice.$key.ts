import { createFileRoute } from "@tanstack/react-router";
import { isClipKey } from "@/lib/voice-clip-key";

/** Plays back a presenter line that has already been voiced and saved. It never makes a new one, so it costs nothing to call. */
export const Route = createFileRoute("/api/voice/$key")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!isClipKey(params.key)) return new Response("Bad clip name", { status: 400 });
        const { readClip } = await import("@/lib/voice-clips.server");
        const clip = await readClip(params.key).catch(() => null);
        if (!clip)
          return new Response("Not voiced yet", {
            status: 404,
            headers: { "Cache-Control": "no-store" },
          });
        return new Response(clip, {
          headers: {
            "Content-Type": clip.type || "audio/wav",
            "Cache-Control": "public, max-age=604800, immutable",
          },
        });
      },
    },
  },
});
