import { PNC_YEARS, type PncCell } from "@/lib/pnc-nationality.data";

export interface TrendSeries {
  name: string;
  cells: readonly PncCell[];
}
const STROKES = [
  "stroke-chart-1 fill-chart-1",
  "stroke-chart-2 fill-chart-2",
  "stroke-chart-3 fill-chart-3",
  "stroke-chart-4 fill-chart-4",
];
const SWATCH = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4"];
const W = 640;
const H = 260;
const PAD = { l: 56, r: 30, t: 14, b: 30 };

/** Published counts by year. Suppressed and unlisted years leave a gap — no point is drawn or joined across. */
export function PncTrendChart({ series, label }: { series: TrendSeries[]; label: string }) {
  const max = Math.max(
    1,
    ...series.flatMap((s) => s.cells.filter((c): c is number => typeof c === "number")),
  );
  const step = (W - PAD.l - PAD.r) / (PNC_YEARS.length - 1);
  const x = (i: number) => PAD.l + i * step;
  const y = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        className="h-auto w-full rounded-md border border-night-line bg-night-panel"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} className="stroke-night-line" />
            <text
              x={PAD.l - 8}
              y={y(t) + 4}
              textAnchor="end"
              className="fill-night-muted font-mono text-[11px]"
            >
              {t.toLocaleString("en-GB")}
            </text>
          </g>
        ))}
        {PNC_YEARS.map((yr, i) => (
          <text
            key={yr}
            x={x(i)}
            y={H - 8}
            textAnchor="middle"
            className="fill-night-muted font-mono text-[11px]"
          >
            {yr}
          </text>
        ))}
        {series.map((s, si) => {
          const segments: string[] = [];
          let open = false;
          s.cells.forEach((c, i) => {
            if (typeof c === "number") {
              segments.push(`${open ? "L" : "M"}${x(i).toFixed(1)},${y(c).toFixed(1)}`);
              open = true;
            } else open = false;
          });
          return (
            <g key={s.name} className={STROKES[si % STROKES.length]}>
              <path d={segments.join(" ")} fill="none" strokeWidth={2.5} strokeLinejoin="round" />
              {s.cells.map((c, i) =>
                typeof c === "number" ? (
                  <circle key={i} cx={x(i)} cy={y(c)} r={3.5} stroke="none">
                    <title>{`${s.name}, ${PNC_YEARS[i]}: ${c.toLocaleString("en-GB")}`}</title>
                  </circle>
                ) : null,
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-night-muted">
        {series.map((s, si) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`size-2.5 rounded-full ${SWATCH[si % SWATCH.length]}`}
            />
            {s.name}
          </span>
        ))}
        <span>Gaps in a line are suppressed or unlisted years — never zero.</span>
      </figcaption>
    </figure>
  );
}
