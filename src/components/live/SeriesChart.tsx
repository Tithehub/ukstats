import { fmtValue } from "@/lib/live/energy/prices";

export interface ChartSeries {
  label: string;
  points: [year: number, value: number][];
  stroke: string;
  dot: string;
}

const W = 720,
  PAD_L = 52,
  PAD_R = 14,
  PAD_T = 12,
  PAD_B = 26;

/** Yearly published figures as lines on one axis. A missing year is a break in the line, never joined up. Reusable at any size, including the broadcast frame. */
export function SeriesChart({
  series,
  unit,
  label,
  height = 280,
}: {
  series: ChartSeries[];
  unit: string;
  label: string;
  height?: number;
}) {
  const all = series.flatMap((s) => s.points);
  if (all.length < 2)
    return (
      <p className="rounded-lg border border-night-line bg-night p-4 font-mono text-[12px] text-night-muted">
        Not enough published figures to draw this period.
      </p>
    );
  const x0 = Math.min(...all.map((p) => p[0])),
    x1 = Math.max(...all.map((p) => p[0]));
  const y1 = Math.max(...all.map((p) => p[1])) * 1.08;
  const px = (x: number) => PAD_L + ((x - x0) / Math.max(1, x1 - x0)) * (W - PAD_L - PAD_R);
  const py = (y: number) => PAD_T + (1 - y / y1) * (height - PAD_T - PAD_B);
  const ticks = [0, 1, 2, 3].map((k) => (y1 * k) / 3);
  const span = x1 - x0,
    step = span > 40 ? 10 : span > 15 ? 5 : span > 7 ? 2 : 1;
  const years = Array.from({ length: span + 1 }, (_, i) => x0 + i).filter((y) => y % step === 0);
  const summary = `${label}. ${series
    .map((s) => {
      const a = s.points[0],
        b = s.points[s.points.length - 1];
      return a && b
        ? `${s.label}: ${fmtValue(a[1], unit)} ${unit} in ${a[0]}, ${fmtValue(b[1], unit)} ${unit} in ${b[0]}`
        : `${s.label}: no figures`;
    })
    .join(". ")}.`;
  return (
    <figure className="min-w-0">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        role="img"
        aria-label={summary}
        className="w-full select-none"
      >
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={PAD_L}
              x2={W - PAD_R}
              y1={py(t)}
              y2={py(t)}
              className="stroke-night-line"
              strokeDasharray="3 4"
              strokeWidth={1}
            />
            <text
              x={PAD_L - 6}
              y={py(t) + 4}
              textAnchor="end"
              className="fill-night-muted font-mono text-[11px]"
            >
              {fmtValue(t, unit)}
            </text>
          </g>
        ))}
        {years.map((y) => (
          <text
            key={y}
            x={px(y)}
            y={height - 8}
            textAnchor="middle"
            className="fill-night-muted font-mono text-[11px]"
          >
            {y}
          </text>
        ))}
        {series.map((s) => {
          let d = "";
          s.points.forEach(([x, y], i) => {
            const gap = i > 0 && x - s.points[i - 1]![0] > 1;
            d += `${i === 0 || gap ? "M" : "L"}${px(x).toFixed(1)},${py(y).toFixed(1)}`;
          });
          return (
            <g key={s.label}>
              <path
                d={d}
                fill="none"
                strokeWidth={2.5}
                strokeLinejoin="round"
                className={s.stroke}
              />
              {s.points.length <= 30
                ? s.points.map(([x, y]) => (
                    <circle
                      key={x}
                      cx={px(x)}
                      cy={py(y)}
                      r={3}
                      className={`${s.stroke} fill-night`}
                      strokeWidth={2}
                    >
                      <title>{`${s.label}, ${x}: ${fmtValue(y, unit)} ${unit}`}</title>
                    </circle>
                  ))
                : null}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-night-muted">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2.5 rounded-sm ${s.dot}`} />
            {s.label}
          </span>
        ))}
        <span className="font-mono">Unit: {unit}</span>
      </figcaption>
    </figure>
  );
}
