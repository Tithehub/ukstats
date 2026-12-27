import type { LiveSourceInfo } from "../source";

const MIN = 60_000;
const ELEXON_LICENCE =
  "https://www.elexon.co.uk/bsc/data/balancing-mechanism-reporting-agent/copyright-licence-bmrs-data/";
const elexon = (year: number) =>
  `Contains BMRS data © Elexon Limited copyright and database right ${year}.`;

export type EnergySourceId = "fuel" | "demand" | "frequency" | "price" | "carbon" | "solar";

/** Licence terms read from each publisher on 13 Dec 2026. */
export function energySources(year: number): Record<EnergySourceId, LiveSourceInfo> {
  return {
    fuel: {
      id: "fuel",
      publisher: "Elexon",
      dataset: "Generation by fuel type (FUELINST)",
      url: "https://bmrs.elexon.co.uk/generation-by-fuel-type",
      licence: "BMRS Data Licence",
      licenceUrl: ELEXON_LICENCE,
      attribution: elexon(year),
      cadenceMs: 5 * MIN,
      lagMs: 10 * MIN,
      cadenceLabel: "every 5 minutes",
      coverage:
        "Great Britain, generators metered on the transmission system, and each interconnector",
      limits:
        "Leaves out generation connected to local networks, which is most solar and some wind. Battery storage is not reported as its own category.",
    },
    demand: {
      id: "demand",
      publisher: "Elexon",
      dataset: "Initial National Demand Outturn (INDO)",
      url: "https://bmrs.elexon.co.uk/demand-outturn",
      licence: "BMRS Data Licence",
      licenceUrl: ELEXON_LICENCE,
      attribution: elexon(year),
      cadenceMs: 30 * MIN,
      lagMs: 30 * MIN,
      cadenceLabel: "every half hour, about 30 minutes after the period starts",
      coverage: "Great Britain national demand",
      limits:
        "An average over each half hour, published after the period ends. It leaves out demand met by generation on local networks, pumped-storage pumping and exports.",
    },
    frequency: {
      id: "frequency",
      publisher: "Elexon",
      dataset: "System frequency (FREQ)",
      url: "https://bmrs.elexon.co.uk/rolling-system-frequency",
      licence: "BMRS Data Licence",
      licenceUrl: ELEXON_LICENCE,
      attribution: elexon(year),
      cadenceMs: 2 * MIN,
      lagMs: 4 * MIN,
      cadenceLabel: "15-second readings, released about every 2 minutes",
      coverage: "Great Britain transmission system",
      limits: "Readings reach the public feed a couple of minutes after they are taken.",
    },
    price: {
      id: "price",
      publisher: "Elexon",
      dataset: "Market Index Data (MID), APX provider",
      url: "https://bmrs.elexon.co.uk/market-index-prices",
      licence: "BMRS Data Licence",
      licenceUrl: ELEXON_LICENCE,
      attribution: elexon(year),
      cadenceMs: 30 * MIN,
      lagMs: 30 * MIN,
      cadenceLabel: "every half hour",
      coverage: "Great Britain short-term wholesale trades",
      limits:
        "The volume-weighted price of short-term trades on the APX exchange for one settlement period. It is not a household tariff and not the day-ahead auction price.",
    },
    carbon: {
      id: "carbon",
      publisher: "NESO Carbon Intensity API",
      dataset: "National carbon intensity",
      url: "https://carbonintensity.org.uk/",
      licence: "CC BY 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
      attribution: "Carbon Intensity API — National Energy System Operator, CC BY 4.0.",
      cadenceMs: 30 * MIN,
      lagMs: 0 * MIN,
      cadenceLabel: "every half hour",
      coverage: "Great Britain",
      estimated: true,
      limits:
        "A modelled figure. The current half hour is a forecast until the publisher posts its estimate of the actual value.",
    },
    solar: {
      id: "solar",
      publisher: "Sheffield Solar",
      dataset: "PV_Live national solar outturn",
      url: "https://www.solar.sheffield.ac.uk/pvlive/",
      licence: "CC BY 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
      attribution: "PV_Live by Sheffield Solar, CC BY 4.0.",
      cadenceMs: 30 * MIN,
      lagMs: 30 * MIN,
      cadenceLabel: "every half hour",
      coverage: "Great Britain",
      estimated: true,
      limits:
        "An estimate from a sample of monitored solar sites, revised later by the publisher. Solar is not metered nationally.",
    },
  };
}
