import { expandRegions, rowRegions } from "@/lib/sponsor-regions";
/**
 * Which sponsor lines a visitor is allowed to see.
 *
 * Test and real sponsorships share one table, and a signed-in sponsor can read
 * their own row before it is approved. So every render filters here too —
 * a test line, or a line you haven't approved, must never reach the live site.
 */
export type SponsorVisibilityRow = {
  id: string;
  name: string;
  url: string;
  tagline: string | null;
  approved: boolean;
  active: boolean;
  paid: boolean;
  environment: string | null;
  starts_at: string | null;
  ends_at: string | null;
  /** What the entry is: only "paying" has a card subscription behind it. Absent on older reads, which are treated as paying only when nothing says otherwise. */
  kind?: string | null;
};

export type SponsorKind = "paying" | "founder" | "listed" | "connected" | "internal" | "expired";
export const sponsorKind = (row: { kind?: string | null }): SponsorKind =>
  row.kind === "founder" ||
  row.kind === "listed" ||
  row.kind === "connected" ||
  row.kind === "internal" ||
  row.kind === "expired"
    ? row.kind
    : "paying";
/** The words shown beside an entry. Only a paying sponsor is ever called a sponsor or supporter. */
export function sponsorLabel(row: { kind?: string | null; plan?: string | null }): string {
  const k = sponsorKind(row);
  return k === "paying"
    ? row.plan === "supporter"
      ? "Supporter"
      : "Sponsor"
    : k === "founder"
      ? "Founder's venture"
      : k === "connected"
        ? "Connected company"
        : k === "internal"
          ? "UKStats"
          : "Listed by UKStats";
}

export function visibleSponsors<T extends SponsorVisibilityRow>(
  rows: readonly T[],
  environment: string,
  now: Date = new Date(),
): T[] {
  const iso = now.toISOString();
  return rows.filter(
    (row) =>
      row.approved === true &&
      row.active === true &&
      row.paid === true &&
      sponsorKind(row) !== "expired" &&
      row.environment === environment &&
      (!row.starts_at || row.starts_at <= iso) &&
      (!row.ends_at || row.ends_at > iso),
  );
}

/** Sponsors featured on a page for `region` ("uk" or a country code): worldwide, group and country picks covering it. */
export function sponsorsForRegion<T extends { region?: string | null; regions?: string[] | null }>(
  rows: readonly T[],
  region: string,
): T[] {
  return rows.filter((r) => {
    const e = expandRegions(rowRegions(r));
    return e === "all" || e.has(region);
  });
}

/** Region of a page from its path: a known country code as first segment, otherwise the UK register. */
export function regionFromPath(pathname: string, countryCodes: readonly string[]): string {
  const first = pathname.split("/").filter(Boolean)[0]?.toLowerCase() ?? "";
  return countryCodes.includes(first) ? first : "uk";
}

/** The `size` sponsors shown at rotation step `tick`, wrapping round the list. */
export function rotationWindow<T>(rows: readonly T[], tick: number, size: number): T[] {
  if (rows.length <= size) return [...rows];
  const start = (tick * size) % rows.length;
  return Array.from({ length: size }, (_, i) => rows[(start + i) % rows.length] as T);
}

/** Fair rotation order: everyone gets equal turns; a random starting point per visit means nobody is always first. */
export function fairOrder<T>(rows: readonly T[], seed: number): T[] {
  if (rows.length === 0) return [];
  const start = Math.abs(Math.floor(seed)) % rows.length;
  return [...rows.slice(start), ...rows.slice(0, start)];
}

/** A sponsor line ready to render in the banner: the visibility fields plus its reach, plan and picture. */
export type SponsorBannerRow = SponsorVisibilityRow & {
  region: string | null;
  regions: string[] | null;
  plan: string | null;
  banner_url: string | null;
  banner_path: string | null;
  banner_link: string | null;
  logo_path?: string | null;
  stream_path?: string | null;
  qr_url?: string | null;
  logo_link?: string | null;
  stream_link?: string | null;
};

/** Attaches each line's short-lived picture address; a line with no picture, or no address issued for it, gets null. */
export function withBannerLinks<T extends { banner_path: string | null }>(
  rows: readonly T[],
  urlByPath: ReadonlyMap<string, string>,
): (T & { banner_link: string | null })[] {
  return rows.map((r) => ({
    ...r,
    banner_link: r.banner_path ? (urlByPath.get(r.banner_path) ?? null) : null,
  }));
}

/** Section headings on the sponsors page, in display order. */
export const KIND_SECTIONS: { kind: SponsorKind; title: string; about: string }[] = [
  {
    kind: "paying",
    title: "Paid sponsors",
    about: "Independent businesses and people with a sponsorship arrangement with UKStats.",
  },
  {
    kind: "founder",
    title: "Founder's ventures",
    about:
      "Businesses founded or led by UKStats' founder, Marco Mead. They are not independent paying sponsors.",
  },
  {
    kind: "connected",
    title: "Connected companies",
    about: "Businesses with a confirmed relationship to the founder.",
  },
  { kind: "internal", title: "UKStats promotions", about: "UKStats' own products and services." },
  {
    kind: "listed",
    title: "Listed by UKStats",
    about: "Shown by UKStats without a sponsorship payment.",
  },
];

/** Rotating promotional places on a page. */
export const PROMO_SLOTS = 6;
/** Paying sponsors always keep their places; founder ventures and other unpaid entries only fill the places left unsold. */
export function fillUnsold<T extends { kind?: string | null }>(
  rows: readonly T[],
  slots = PROMO_SLOTS,
): T[] {
  const paying = rows.filter((r) => sponsorKind(r) === "paying");
  const house = rows.filter((r) => sponsorKind(r) !== "paying");
  return [...paying, ...house.slice(0, Math.max(0, slots - paying.length))];
}
