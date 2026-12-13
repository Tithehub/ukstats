// The sponsor card's line-up on section broadcasts. Pure.
// Paying sponsors keep their places; founder's ventures and other unpaid entries, then UKStats' own promotions, only fill places left unsold.
import { PRODUCTS, SPONSOR_POUNDS } from "@/lib/products";
import { PROMO_SLOTS, fillUnsold, sponsorKind, sponsorLabel } from "@/lib/sponsor-visibility";

/** Wording above a name on the card: only a business with a payment record is "Sponsored by". */
export const sponsorTag = (row: { kind?: string | null; plan?: string | null }): string => (sponsorKind(row) === "paying" ? "Sponsored by" : sponsorLabel(row));

export interface PromoCard { id: string; name: string; label: string; qr: string; tag: string }
const price = (id: string) => PRODUCTS.find((p) => p.id === id)?.price ?? "";
const site = (path: string) => `https://ukstats.co.uk${path}?ref=section_broadcast`;
/** UKStats' own products; every price is read from the product list. The first is always the working "Sponsor this broadcast" call. */
export const UKSTATS_PROMOS: PromoCard[] = [
  { id: "promo-sponsor", name: "Sponsor this broadcast", label: `ukstats.co.uk/advertise · from £${SPONSOR_POUNDS.supporter_monthly}/month`, qr: site("/advertise"), tag: "UKStats promotion" },
  { id: "promo-rent", name: "Rent UKStats", label: `ukstats.co.uk/rent · ${price("stream")}`, qr: site("/rent"), tag: "UKStats promotion" },
  { id: "promo-reports", name: "Daily PDF report", label: "ukstats.co.uk/reports", qr: site("/reports"), tag: "UKStats promotion" },
];

/** Card order: sponsors as `fillUnsold` leaves them, then promotions in the places still empty — at least the sponsorship call, so the card is never blank. */
export function cardLineup<T extends { kind?: string | null }>(rows: readonly T[], slots = PROMO_SLOTS): { sponsors: T[]; promos: PromoCard[] } {
  const sponsors = fillUnsold(rows, slots);
  return { sponsors, promos: UKSTATS_PROMOS.slice(0, Math.max(1, slots - sponsors.length)) };
}
