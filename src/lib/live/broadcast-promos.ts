// The sponsor card's line-up on section broadcasts. Pure.
// Paying sponsors keep their places; founder's ventures and other unpaid entries, then UKStats' own promotions, only fill places left unsold.
import { PRODUCTS, SPONSOR_POUNDS } from "@/lib/products";
import { PROMO_SLOTS, fillUnsold, sponsorKind, sponsorLabel } from "@/lib/sponsor-visibility";

/** Wording above a name on the card: only a business with a payment record is "Sponsored by". */
export const sponsorTag = (row: { kind?: string | null; plan?: string | null }): string =>
  sponsorKind(row) === "paying" ? "Sponsored by" : sponsorLabel(row);

export interface PromoCard {
  id: string;
  name: string;
  label: string;
  qr: string;
  tag: string;
}
const price = (id: string) => PRODUCTS.find((p) => p.id === id)?.price ?? "";
/** Each LIVE channel gets its own campaign code, so a visit can be traced to the broadcast that showed the card. */
export const promoRef = (channel: string) =>
  `live_${channel.replace(/[^a-z0-9]/gi, "").toLowerCase() || "section"}`;
const TAG = "UKStats promotion";
interface PromoSpec {
  id: string;
  name: string;
  path: "/advertise" | "/rent" | "/reports" | "/embed";
  label: string;
  /** Shown without an administrator switching it on. */ on: boolean;
}
/** UKStats' own products as broadcast cards; every price is read from the product list. The first is always the working "Sponsor this broadcast" call.
 *  New cards start switched off: an administrator previews and switches them on from the Agents page. */
export const PROMO_SPECS: PromoSpec[] = [
  {
    id: "promo-sponsor",
    name: "Sponsor this broadcast",
    path: "/advertise",
    label: `ukstats.co.uk/advertise · from £${SPONSOR_POUNDS.supporter_monthly}/month`,
    on: true,
  },
  {
    id: "promo-rent",
    name: "Rent UKStats",
    path: "/rent",
    label: `ukstats.co.uk/rent · ${price("stream")}`,
    on: true,
  },
  {
    id: "promo-reports",
    name: "Daily PDF report",
    path: "/reports",
    label: "ukstats.co.uk/reports",
    on: true,
  },
  {
    id: "promo-local",
    name: "Local business sponsor",
    path: "/advertise",
    label: `ukstats.co.uk/advertise · £${SPONSOR_POUNDS.sponsor_monthly}/month`,
    on: false,
  },
  {
    id: "promo-widgets",
    name: "Branded widgets",
    path: "/rent",
    label: `ukstats.co.uk/rent · ${price("widgets")}`,
    on: false,
  },
  {
    id: "promo-dashboard",
    name: "Branded dashboard",
    path: "/rent",
    label: `ukstats.co.uk/rent · ${price("dashboard")}`,
    on: false,
  },
  {
    id: "promo-api",
    name: "Data feed API",
    path: "/rent",
    label: `ukstats.co.uk/rent · from ${price("api_small")}`,
    on: false,
  },
  {
    id: "promo-free-widgets",
    name: "Free UK stats widgets",
    path: "/embed",
    label: "ukstats.co.uk/embed",
    on: false,
  },
];
export const DEFAULT_PROMOS: string[] = PROMO_SPECS.filter((p) => p.on).map((p) => p.id);
/** What an administrator saved, reduced to cards that exist; the sponsorship call can never be switched off, so the card is never blank. */
export const cleanPromoChoice = (ids: unknown): string[] => {
  const picked = Array.isArray(ids)
    ? PROMO_SPECS.filter((p) => ids.includes(p.id)).map((p) => p.id)
    : DEFAULT_PROMOS;
  return picked.includes("promo-sponsor") ? picked : ["promo-sponsor", ...picked];
};
export const promoCards = (
  channel: string,
  enabled: readonly string[] = DEFAULT_PROMOS,
): PromoCard[] =>
  PROMO_SPECS.filter((p) => enabled.includes(p.id)).map((p) => ({
    id: p.id,
    name: p.name,
    label: p.label,
    qr: `https://ukstats.co.uk${p.path}?ref=${promoRef(channel)}`,
    tag: TAG,
  }));
/** The cards shown by default. */
export const UKSTATS_PROMOS: PromoCard[] = promoCards("section");

/** Card order: sponsors as `fillUnsold` leaves them, then promotions in the places still empty — at least the sponsorship call, so the card is never blank. Promotions never take a sponsor's place. */
export function cardLineup<T extends { kind?: string | null }>(
  rows: readonly T[],
  slots = PROMO_SLOTS,
  promos: readonly PromoCard[] = UKSTATS_PROMOS,
): { sponsors: T[]; promos: PromoCard[] } {
  const sponsors = fillUnsold(rows, slots);
  return { sponsors, promos: promos.slice(0, Math.max(1, slots - sponsors.length)) };
}
