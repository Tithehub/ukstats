import type { Flow, Mix } from "@/lib/live/energy/calc";
import { FUEL_BG, gw, mwText, pct } from "./energy-view";

/** Stacked bar of everything supplying the system right now; widths animate only when a new reading arrives. */
export function MixBar({ mix, tall = false }: { mix: Mix; tall?: boolean }) {
  const shown = mix.items.filter((i) => i.mw > 0);
  return (
    <div
      role="img"
      aria-label={`Generation mix: ${shown.map((i) => `${i.label} ${pct(i.share)} percent`).join(", ")}.`}
      className={`flex w-full overflow-hidden rounded-md border border-night-line ${tall ? "h-14" : "h-8"}`}
    >
      {shown.map((i) => (
        <div
          key={i.key}
          className={`${FUEL_BG[i.key] ?? "bg-fuel-other"} h-full transition-[width] duration-700 ease-out motion-reduce:transition-none`}
          style={{ width: `${i.share * 100}%` }}
        />
      ))}
    </div>
  );
}

export function MixTable({ mix }: { mix: Mix }) {
  return (
    <table className="w-full text-left text-[14px]">
      <caption className="sr-only">Electricity supplied to Great Britain by source</caption>
      <thead className="font-mono text-[11px] uppercase tracking-wider text-night-muted">
        <tr>
          <th scope="col" className="py-1.5 font-medium">
            Source
          </th>
          <th scope="col" className="py-1.5 text-right font-medium">
            GW
          </th>
          <th scope="col" className="py-1.5 text-right font-medium">
            Share
          </th>
        </tr>
      </thead>
      <tbody>
        {mix.items.map((i) => (
          <tr key={i.key} className="border-t border-night-line/60">
            <th scope="row" className="py-1.5 font-normal">
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-3 shrink-0 rounded-sm ${FUEL_BG[i.key] ?? "bg-fuel-other"}`}
                />
                {i.label}
                {i.estimated ? (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-electric-soft">
                    Estimated
                  </span>
                ) : null}
              </span>
            </th>
            <td className="py-1.5 text-right font-mono tabular-nums">{gw(i.mw)}</td>
            <td className="py-1.5 text-right font-mono tabular-nums">{pct(i.share)}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const flowWord = (f: Flow) => (f.mw > 0 ? "Importing" : f.mw < 0 ? "Exporting" : "No flow");

export function FlowTable({ flows }: { flows: Flow[] }) {
  return (
    <table className="w-full text-left text-[14px]">
      <caption className="sr-only">Electricity flowing through each interconnector</caption>
      <thead className="font-mono text-[11px] uppercase tracking-wider text-night-muted">
        <tr>
          <th scope="col" className="py-1.5 font-medium">
            Interconnector
          </th>
          <th scope="col" className="py-1.5 font-medium">
            To / from
          </th>
          <th scope="col" className="py-1.5 font-medium">
            Direction
          </th>
          <th scope="col" className="py-1.5 text-right font-medium">
            MW
          </th>
        </tr>
      </thead>
      <tbody>
        {flows.map((f) => (
          <tr key={f.code} className="border-t border-night-line/60">
            <th scope="row" className="py-1.5 font-normal">
              {f.name}
            </th>
            <td className="py-1.5 text-night-muted">{f.country}</td>
            <td
              className={`py-1.5 ${f.mw > 0 ? "text-fresh" : f.mw < 0 ? "text-electric-soft" : "text-night-muted"}`}
            >
              {flowWord(f)}
            </td>
            <td className="py-1.5 text-right font-mono tabular-nums">{mwText(Math.abs(f.mw))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
