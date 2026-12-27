import type { Flow } from "@/lib/live/energy/calc";

/** Display helpers for Energy LIVE. Formatting is fixed to en-GB so the server and the browser print the same text. */

export const FUEL_BG: Record<string, string> = {
  wind: "bg-fuel-wind",
  solar: "bg-fuel-solar",
  nuclear: "bg-fuel-nuclear",
  gas: "bg-fuel-gas",
  biomass: "bg-fuel-biomass",
  hydro: "bg-fuel-hydro",
  pumped: "bg-fuel-pumped",
  coal: "bg-fuel-coal",
  oil: "bg-fuel-oil",
  imports: "bg-fuel-imports",
  other: "bg-fuel-other",
};

const nf = (d: number) =>
  new Intl.NumberFormat("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
const F0 = nf(0),
  F1 = nf(1),
  F2 = nf(2),
  F3 = nf(3);

export const gw = (mw: number) => F2.format(mw / 1000);
export const gw1 = (mw: number) => F1.format(mw / 1000);
export const mwText = (mw: number) => F0.format(Math.round(mw));
export const pct = (share: number) => F1.format(share * 100);
export const hz = (v: number) => F3.format(v);
export const gwh = (v: number) => F1.format(v);
export const money = (v: number) => F2.format(v);
export const whole = (v: number) => F0.format(v);

export const flowWord = (f: Flow) => (f.mw > 0 ? "Importing" : f.mw < 0 ? "Exporting" : "No flow");
