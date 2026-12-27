import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Timed job: voices the presenter lines due on air that have no saved clip yet, in air-time order, within the spending limits. */
export const Route = createFileRoute("/api/public/voice-tick")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { voiceTick } = await import("@/lib/voice-rundown.server");
        const r = await voiceTick();
        return Response.json({
          ok: true,
          needed: r.needed,
          ready: r.ready,
          voiced: r.voiced,
          stopped: r.stopped,
        });
      },
    },
  },
});
