import { useMemo, useState } from "react";
import { fmtMeasured } from "@/lib/live/source";
import { gw } from "./energy-view";

const W = 720,
  PAD_L = 46,
  PAD_R = 10,
  PAD_T = 12,
  PAD_B = 26;

/**
 * Line chart of published readings in GW. A stretch with no published reading is drawn as a break
 * in the line, never joined up.
 */
export function LiveChart({
  points,
  stepMs,
  label,
  today,
  height = 260,
  stroke = 2,
}: {
  points: [t: string, mw: number][];
  stepMs: number;
  label: string;
  today: string;
  height?: number;
  stroke?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const g = useMemo(() => {
    if (points.length < 2) return null;
    const xs = points.map((p) => Date.parse(p[0]));
    const ys = points.map((p) => p[1]);
    const x0 = xs[0]!,
      x1 = xs[xs.length - 1]!;
    const lo = Math.min(...ys),
      hi = Math.max(...ys);
    const pad = Math.max((hi - lo) * 0.08, 200);
    const y0 = Math.max(0, lo - pad),
      y1 = hi + pad;
    const px = (x: number) => PAD_L + ((x - x0) / Math.max(1, x1 - x0)) * (W - PAD_L - PAD_R);
    const py = (y: number) =>
      PAD_T + (1 - (y - y0) / Math.max(1, y1 - y0)) * (height - PAD_T - PAD_B);
    let d = "";
    xs.forEach((x, i) => {
      const gap = i > 0 && x - xs[i - 1]! > stepMs * 2.5;
      d += `${i === 0 || gap ? "M" : "L"}${px(x).toFixed(1)},${py(ys[i]!).toFixed(1)}`;
    });
    const ticks = [0, 1, 2, 3].map((k) => y0 + ((y1 - y0) * k) / 3);
    const iLo = ys.indexOf(lo),
      iHi = ys.indexOf(hi);
    return { xs, ys, px, py, d, ticks, iLo, iHi };
  }, [points, stepMs, height]);

  if (!g)
    return (
      <p className="rounded-lg border border-night-line bg-night p-4 font-mono text-[12px] text-night-muted">
        Not enough published readings to draw this period.
      </p>
    );

  const first = points[0]!,
    last = points[points.length - 1]!;
  const h = hover !== null ? points[hover] : null;
  const summary = `${label}. ${points.length} published readings from ${fmtMeasured(first[0])} to ${fmtMeasured(last[0])}. Lowest ${gw(points[g.iLo]![1])} GW at ${fmtMeasured(points[g.iLo]![0])}; highest ${gw(points[g.iHi]![1])} GW at ${fmtMeasured(points[g.iHi]![0])}.`;

  return (
    <figure className="min-w-0">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        role="img"
        aria-label={summary}
        className="w-full touch-pan-y select-none"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          let best = 0,
            bd = Infinity;
          g.xs.forEach((v, i) => {
            const dd = Math.abs(g.px(v) - x);
            if (dd < bd) {
              bd = dd;
              best = i;
            }
          });
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      >
        {g.ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD_L}
              x2={W - PAD_R}
              y1={g.py(t)}
              y2={g.py(t)}
              className="stroke-night-line"
              strokeWidth={1}
              strokeDasharray="3 4"
            />
            <text
              x={PAD_L - 6}
              y={g.py(t) + 4}
              textAnchor="end"
              className="fill-night-muted font-mono text-[11px]"
            >
              {(t / 1000).toFixed(0)}
            </text>
          </g>
        ))}
        <text x={4} y={12} className="fill-night-muted font-mono text-[10px]">
          GW
        </text>
        <path
          d={g.d}
          fill="none"
          className="stroke-electric"
          strokeWidth={stroke}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <text x={PAD_L} y={height - 6} className="fill-night-muted font-mono text-[11px]">
          {fmtMeasured(first[0], today)}
        </text>
        <text
          x={W - PAD_R}
          y={height - 6}
          textAnchor="end"
          className="fill-night-muted font-mono text-[11px]"
        >
          {fmtMeasured(last[0], today)}
        </text>
        {h && hover !== null ? (
          <g>
            <line
              x1={g.px(g.xs[hover]!)}
              x2={g.px(g.xs[hover]!)}
              y1={PAD_T}
              y2={height - PAD_B}
              className="stroke-night-muted"
              strokeWidth={1}
            />
            <circle cx={g.px(g.xs[hover]!)} cy={g.py(h[1])} r={4} className="fill-electric" />
          </g>
        ) : null}
      </svg>
      <figcaption className="mt-2 min-h-10 font-mono text-[12px] leading-snug text-night-muted">
        {h ? (
          <span className="text-night-fg">
            {gw(h[1])} GW · {fmtMeasured(h[0], today)}
          </span>
        ) : (
          summary
        )}
      </figcaption>
    </figure>
  );
}
