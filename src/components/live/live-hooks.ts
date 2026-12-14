import { useEffect, useRef, useState } from "react";

/** A clock that starts at the time the page was written out (so server and browser agree) and then follows real time. */
export function useNow(initialIso: string, everyMs = 15_000): number {
  const [now, setNow] = useState(() => Date.parse(initialIso));
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

/** Glide from the previous verified reading to the next one. Never moves on its own between readings. */
export function useTween(target: number | null, ms = 700): number | null {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (
      target === null ||
      start === null ||
      start === target ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      from.current = target;
      setShown(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const v = start + (target - start) * (1 - Math.pow(1 - k, 3));
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shown;
}
