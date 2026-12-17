import type { Lighting } from "@/lib/london/light";
import type { SceneWeather } from "@/lib/london/weather";

/**
 * The still-picture version of the scene: used on the Lite level, while the 3D view loads and whenever 3D cannot run.
 * The pictures are renders of this page's own model. Time of day and weather still change it: day and night
 * pictures cross-fade with the real sun, and cloud, fog and rain are laid over it.
 */
export function LondonStill({ day, night, light, weather, motion }: { day: string; night: string; light: Lighting | null; weather: SceneWeather; motion: boolean }) {
  const n = light?.night ?? 0;
  const dusk = light ? Math.max(0, 1 - Math.abs(n - 0.5) * 2) : 0;
  const dim = Math.min(0.45, weather.cloud * 0.22 + weather.rain * 0.12);
  return (
    <div className="absolute inset-0 overflow-hidden bg-night" aria-hidden="true">
      <div className="absolute inset-0 bg-linear-to-b from-night-panel via-night to-night" />
      {day ? <img src={day} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 size-full object-cover" /> : null}
      {night ? (
        <img src={night} alt="" decoding="async" className="absolute inset-0 size-full object-cover transition-opacity duration-1000" style={{ opacity: n }} />
      ) : null}
      <div className="absolute inset-0 bg-linear-to-t from-ageing/40 via-ageing/10 to-transparent mix-blend-soft-light" style={{ opacity: dusk }} />
      <div className="absolute inset-0 bg-night" style={{ opacity: dim * (1 - n) }} />
      <div className="absolute inset-0 bg-night-fg" style={{ opacity: weather.fog * 0.5 * (1 - n * 0.6) + weather.snow * 0.12 }} />
      {weather.rain > 0 || weather.snow > 0 ? (
        <div className={`london-fall absolute -inset-[10%] ${weather.snow > weather.rain ? "london-snow" : ""} ${motion ? "london-fall-move" : ""}`} style={{ opacity: 0.25 + Math.max(weather.rain, weather.snow) * 0.4 }} />
      ) : null}
    </div>
  );
}
