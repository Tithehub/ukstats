/**
 * Recorded Crimes and Offences, published by the Scottish Government on
 * data.gov.scot as one CSV (council areas × years × crime groups). Pure parser:
 * it reads the publisher's own counts for the newest year and nothing else.
 */
export const SCOT_CRIME_PAGE = "https://data.gov.scot/dataset/recorded_crimes_and_offences";
export const SCOT_CRIME_CSV = `${SCOT_CRIME_PAGE}/resource/3716a560-80b0-4860-b11f-6a53d24deb21/download`;

export interface ScotCrimeRow {
  area: string;
  name: string;
  label: string;
  count: number;
}

/** Council-area counts for the newest year in the file, for the requested crime labels only. */
export function parseScotCrime(
  csv: string,
  labels: string[],
): { period: string; rows: ScotCrimeRow[] } | null {
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/);
  const head = (lines[0] ?? "").split(",").map((h) => h.trim());
  const want = [
    "GeographyCode",
    "GeographyName",
    "GeographyType",
    "DateCode",
    "Measurement",
    "Units",
    "Value",
    "Crime Or Offence",
  ];
  if (want.some((h, i) => head[i] !== h)) return null;
  const wanted = new Set(labels);
  const picked: (ScotCrimeRow & { year: string })[] = [];
  let latest = "";
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line) continue;
    const cells = line.split(",");
    if (cells.length < 8) continue;
    const year = cells[3]!;
    if (!/^\d{4}\/\d{4}$/.test(year)) continue;
    if (year > latest) latest = year;
    if (cells[4] !== "Count" || !cells[0]!.startsWith("S12")) continue;
    // The crime label is the last column and may itself contain commas.
    const label = cells.slice(7).join(",").replace(/^"|"$/g, "").trim();
    if (!wanted.has(label)) continue;
    const raw = cells[6]!.trim();
    const count = Number(raw);
    if (raw === "" || !Number.isFinite(count)) continue;
    picked.push({ area: cells[0]!, name: cells[1]!, label, count, year });
  }
  const rows = picked.filter((r) => r.year === latest).map(({ year: _y, ...r }) => r);
  return latest && rows.length ? { period: latest, rows } : null;
}
