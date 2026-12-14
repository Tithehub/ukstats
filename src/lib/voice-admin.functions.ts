import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dayLimitFor, londonDay, parseVoiceSettings, type VoiceSettings } from "./voice-budget";

export interface VoiceStats {
  today: number;
  month: number;
  made: number;
  ready: number;
  making: number;
  failed: number;
  unknown: number;
  bytes: number;
  seconds: number;
}
export interface VoiceDashboard {
  settings: VoiceSettings;
  stats: VoiceStats;
  dayLimit: number;
  plan: { needed: number; ready: number; pending: number } | null;
  lastRun: string | null;
  lastVoiced: number;
  stopped: string | null;
  blockedUntil: string | null;
  blockedWhy: string | null;
}

/** Admin only: presenter voice spend, saved clips and what the running order still needs. Reads only; voices nothing. */
export const getVoiceDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<VoiceDashboard | null> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) return null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { readVoiceConfig } = await import("./voice-studio.server");
    const { voiceTick } = await import("./voice-rundown.server");
    const [{ settings, state }, { data: raw }, plan] = await Promise.all([
      readVoiceConfig(),
      supabaseAdmin.rpc("voice_stats"),
      voiceTick({ dry: true }).catch(() => null),
    ]);
    const s = (raw ?? {}) as Record<string, unknown>;
    const n = (k: string) => Number(s[k] ?? 0) || 0;
    return {
      settings,
      dayLimit: dayLimitFor(settings, londonDay(new Date())),
      stats: {
        today: n("today"),
        month: n("month"),
        made: n("made"),
        ready: n("ready"),
        making: n("making"),
        failed: n("failed"),
        unknown: n("unknown"),
        bytes: n("bytes"),
        seconds: n("seconds"),
      },
      plan: plan ? { needed: plan.needed, ready: plan.ready, pending: plan.pending } : null,
      lastRun: state.lastRun,
      lastVoiced: state.voiced,
      stopped: state.stopped,
      blockedUntil:
        state.blockedUntil && Date.parse(state.blockedUntil) > Date.now()
          ? state.blockedUntil
          : null,
      blockedWhy: state.blockedWhy,
    };
  });

/** Admin only: pause or resume new voicing and change the spending limits. Takes effect on the next line. */
export const setVoiceSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (d: { paused: boolean; firstDayLimit: number; dailyLimit: number; monthlyLimit: number }) =>
      parseVoiceSettings(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: boolean }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Admins only");
    const { readVoiceConfig, writeVoiceSettings } = await import("./voice-studio.server");
    const cur = (await readVoiceConfig()).settings;
    return { ok: await writeVoiceSettings({ ...data, firstDay: cur.firstDay }) };
  });

/** Admin only: allow lines with an uncertain or failed outcome to be tried again. Their earlier reservation stays counted as spent. */
export const retryVoiceLines = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Admins only");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("voice_clips")
      .update({ status: "failed", attempts: 0, retry_after: null })
      .in("status", ["unknown", "failed"]);
    return { ok: !error };
  });

export const voiceDashboardQuery = queryOptions({
  queryKey: ["voice-dashboard"],
  queryFn: () => getVoiceDashboard(),
  staleTime: 30_000,
});
