import { useEffect } from "react";
import { recordSponsorCounts } from "@/lib/sponsor-meter.functions";
import {
  isSponsorId,
  startWatch,
  watchStep,
  type CountRow,
  type Placement,
} from "@/lib/sponsor-meter";

// One tally per page, sent about once a minute and when the tab is put away, so measuring adds at most one small request a minute per viewer.
const tally = new Map<string, CountRow>();
let timer: number | null = null;
function send() {
  if (!tally.size) return;
  const rows = [...tally.values()];
  tally.clear();
  void recordSponsorCounts({ data: { rows } }).catch(() => {
    /* a lost send loses one minute of counts; never retried, so nothing is counted twice */
  });
}
function add(id: string, placement: Placement, kind: "shown" | "clicks") {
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

/** Watches the sponsor card on a page a visitor is viewing and counts an impression each time a card has been fully on screen, in a visible tab, for two seconds.
 *  It only reads the page (the card's data-sponsor-id), so the broadcast itself is not changed. Never mounted on clean OBS/TV addresses. */
export function SponsorMeter({ placement }: { placement: Placement }) {
  useEffect(() => {
    let state = startWatch();
    const told = new Set<string>();
    const look = () => {
      const el = document.querySelector<HTMLElement>("[data-sponsor-id]");
      const id = el?.dataset["sponsorId"];
      let seen = null;
      if (el && id) {
        const r = el.getBoundingClientRect();
        seen = {
          id,
          tabVisible: document.visibilityState === "visible",
          onScreen:
            r.width > 0 &&
            r.top >= -1 &&
            r.left >= -1 &&
            r.bottom <= innerHeight + 1 &&
            r.right <= innerWidth + 1,
        };
      }
      const step = watchStep(state, performance.now(), seen);
      state = step.state;
      if (!step.count) return;
      add(step.count, placement, "shown");
      // The visit records get one line per card per page view (reach), not one per rotation.
      if (!told.has(step.count)) {
        told.add(step.count);
        window.__lovableEvents?.track?.("project.sponsor_shown", {
          place: placement,
          label: el?.dataset["sponsorTag"] ?? "",
          business: el?.dataset["sponsorName"] ?? "",
        });
      }
    };
    const t = window.setInterval(look, 500);
    return () => {
      window.clearInterval(t);
      send();
    };
  }, [placement]);
  return null;
}
