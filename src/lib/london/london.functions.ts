import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cleanSettings, type LondonSettings } from "./settings";
import type { WeatherReply } from "./weather";

/** Settings and the shared weather reading for the Living London page. Public: both are shown to visitors. */
export const getLondon = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ settings: LondonSettings; weather: WeatherReply }> => {
    const { loadLondonSettings, loadLondonWeather } = await import("./london.server");
    const settings = await loadLondonSettings();
    const weather = await loadLondonWeather(settings.weatherMinutes);
    return { settings, weather };
  },
);

export const setLondonSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => cleanSettings(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Admins only");
    const { saveLondonSettings } = await import("./london.server");
    return { ok: await saveLondonSettings(data), settings: data };
  });

export const londonQuery = queryOptions({
  queryKey: ["london"],
  queryFn: () => getLondon(),
  staleTime: 5 * 60_000,
  refetchInterval: 10 * 60_000,
});
