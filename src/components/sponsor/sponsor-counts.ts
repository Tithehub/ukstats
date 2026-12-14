import { recordSponsorCounts } from "@/lib/sponsor-meter.functions";
import { isSponsorId, type CountRow, type Placement } from "@/lib/sponsor-meter";

// One tally per page, sent about once a minute and when the tab is put away, so measuring adds at most one small request a minute per viewer.
const tally = new Map<string, CountRow>();
let timer: number | null = null;
export function send() {
  if (!tally.size) return;
  const rows = [...tally.values()];
  tally.clear();
  void recordSponsorCounts({ data: { rows } }).catch(() => {
    /* a lost send loses one minute of counts; never retried, so nothing is counted twice */
  });
}
export function add(id: string, placement: Placement, kind: "shown" | "clicks") {
  if (!isSponsorId(id)) return;
  const key = `${id}|${placement}`,
    row = tally.get(key) ?? { sponsor_id: id, placement, shown: 0, clicks: 0 };
  row[kind] += 1;
  tally.set(key, row);
  if (timer === null) {
    timer = window.setInterval(send, 60_000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") send();
    });
    window.addEventListener("pagehide", send);
  }
}
/** A click on a sponsor's link, from any place a visitor can click one. */
export const countSponsorClick = (id: string, placement: Placement) => add(id, placement, "clicks");
