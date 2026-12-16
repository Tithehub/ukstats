export async function readCommercialPages<T extends { id: string }>(
  fetchPage: (after: string | undefined) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  let after: string | undefined;
  const seen = new Set<string>();
  for (;;) {
    const result = await fetchPage(after);
    if (result.error || !result.data) throw new Error("Commercial records unavailable");
    if (result.data.length === 0) return rows;
    for (const row of result.data) {
      if (!row.id || seen.has(row.id)) throw new Error("Invalid commercial pagination");
      seen.add(row.id);
      rows.push(row);
    }
    after = result.data[result.data.length - 1].id;
  }
}
