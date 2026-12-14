import type { Metric } from "./uk-stats";

/** A held figure is dropped after a week without the publisher answering. */
export const HOLD_MAX_MS = 7 * 86_400_000;
export const HELD_NOTE =
  "The publisher did not answer the latest check. This is the last verified figure with its original publication date, not a new reading.";

export const GONE_NOTE =
  "Source unreachable: the publisher has not answered for over a week, so no figure is shown.";

const unreachable = (m: Metric) =>
  m.value == null && (m.note ?? "").startsWith("Source unreachable");
const inCategory = (list: Metric[], category: Metric["category"]) =>
  list.filter((m) => m.category === category).length;

/**
 * When a publisher fails to answer, keep the figure it last published instead of blanking it.
 * Only a figure that was verified before is kept, unchanged and with its own dates; nothing is carried
 * forward for a figure the publisher answered about, and a held figure expires after `maxHoldMs`.
 */
export function retainLastVerified(
  current: Metric[],
  previous: Metric[],
  nowIso: string,
  maxHoldMs = HOLD_MAX_MS,
): Metric[] {
  const now = Date.parse(nowIso);
  const hold = (p: Metric): Metric | null => {
    if (p.value == null || p.status !== "ok") return null;
    const since = p.heldSince ?? nowIso;
    if (now - Date.parse(since) > maxHoldMs) return null;
    return {
      ...p,
      heldSince: since,
      note: p.heldSince ? p.note : [p.note, HELD_NOTE].filter(Boolean).join(" "),
    };
  };
  const prior = new Map(previous.map((p) => [p.id, p]));
  const out = current.map((m) => {
    if (!unreachable(m)) return m;
    const p = prior.get(m.id);
    return (p ? hold(p) : null) ?? m;
  });
  // A collector that failed outright leaves its figures out altogether. Bring them back only where the
  // topic came back shorter, so a publisher renaming a row does not leave the old row behind.
  const ids = new Set(current.map((m) => m.id));
  for (const p of previous) {
    if (ids.has(p.id) || inCategory(current, p.category) >= inCategory(previous, p.category))
      continue;
    const kept = hold(p);
    if (kept) {
      out.push(kept);
      continue;
    }
    // Never let a known figure vanish: its page and links must keep working. Without a figure we may show,
    // it stays listed with no value (as it was, or blanked once the hold has run out) and its source link.
    const { heldSince: _held, ...rest } = p;
    out.push(
      p.value == null
        ? rest
        : {
            ...rest,
            value: null,
            asOf: null,
            period: null,
            change: null,
            spark: [],
            status: "unavailable",
            note: GONE_NOTE,
          },
    );
  }
  return out;
}
