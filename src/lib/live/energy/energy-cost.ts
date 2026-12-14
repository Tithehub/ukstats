/** Energy cost calculator: plain arithmetic on what the visitor types. Results are estimates, not a quote. */
export interface CostInput {
  /** kWh used in the billing period. */
  elecKwh: number;
  gasKwh: number;
  /** Pence per kWh. */
  elecRate: number;
  gasRate: number;
  /** Pence per day. */
  elecStanding: number;
  gasStanding: number;
  /** Days in the billing period. */
  days: number;
}

export interface CostResult {
  elec: number;
  gas: number;
  total: number;
  perDay: number;
  perMonth: number;
  perYear: number;
}

const ok = (n: number) => Number.isFinite(n) && n >= 0;

/** Pounds for the period and scaled per day, month (a twelfth of a year) and 365-day year. Null when an input is not usable. */
export function energyCost(i: CostInput): CostResult | null {
  if (
    ![i.elecKwh, i.gasKwh, i.elecRate, i.gasRate, i.elecStanding, i.gasStanding].every(ok) ||
    !(i.days >= 1) ||
    !Number.isFinite(i.days)
  )
    return null;
  const elec = (i.elecKwh * i.elecRate + i.elecStanding * i.days) / 100;
  const gas = (i.gasKwh * i.gasRate + i.gasStanding * i.days) / 100;
  const total = elec + gas;
  const perDay = total / i.days;
  return { elec, gas, total, perDay, perMonth: (perDay * 365) / 12, perYear: perDay * 365 };
}
