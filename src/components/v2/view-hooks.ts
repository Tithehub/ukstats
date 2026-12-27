import { useCallback, useEffect, useState } from "react";

/** True once nobody has touched, moved, typed or pressed for `ms`; any of those wakes it. Used to let overlay controls fade back. */
export function useIdleFade(ms = 6000): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let t = window.setTimeout(() => setIdle(true), ms);
    const wake = () => {
      setIdle(false);
      window.clearTimeout(t);
      t = window.setTimeout(() => setIdle(true), ms);
    };
    const evs = ["pointermove", "pointerdown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      window.clearTimeout(t);
      evs.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [ms]);
  return idle;
}

/** Full screen, offered only where the browser can do it (not iPhone Safari or some TVs). */
export function useFullscreen(): { can: boolean; on: boolean; toggle: () => void } {
  const [can, setCan] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    setCan(
      !!document.fullscreenEnabled &&
        typeof document.documentElement.requestFullscreen === "function",
    );
    const change = () => setOn(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  const toggle = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else
      void document.documentElement
        .requestFullscreen()
        .then(() =>
          window.__lovableEvents?.track?.("project.fullscreen_used", { path: location.pathname }),
        )
        .catch(() => {});
  }, []);
  return { can, on, toggle };
}
