import { isWatchPath } from "@/lib/live/channels";
import type { GameEdition } from "@/lib/game-edition";
import { canShowFollowX } from "./follow-x-policy";

export const GAME_POPUP_DELAY_MS = 1500;
/** localStorage: set once the visitor presses Play, so the invitation never returns. */
export const GAME_POPUP_PLAYED_KEY = "ukstats_played_christmas_game";
/** sessionStorage: set when the invitation has been shown, so it appears once per visit. */
export const GAME_POPUP_SEEN_KEY = "ukstats_christmas_game_seen";
export const GAME_PATH = "/games/aim-high-vote-lowe";
/** The founder's dedication page: the only place the parody game is promoted. */
export const DEDICATION_PATH = "/restore-britain";

/** Whether the "Play the Christmas edition" invitation is due on this page — only ever the founder's dedication page. While it is, the Follow-on-X popup stands aside so two popups never stack. */
export function canShowGamePopup(
  pathname: string,
  search: string,
  edition: GameEdition | undefined,
  played: string | null,
  seenThisVisit: string | null,
) {
  if (edition !== "christmas" || played === "true" || seenThisVisit === "true") return false;
  if (!pathname.startsWith(DEDICATION_PATH)) return false;
  // Full-screen and embedded surfaces must stay clear.
  if (
    /^\/(globe|embed|widget|s\/|p\/|\w+\/embed)/.test(pathname) ||
    pathname.includes("/broadcast") ||
    isWatchPath(pathname) ||
    pathname.includes("/embed/")
  )
    return false;
  // Same sign-in, advertise and checkout exclusions as the Follow-on-X popup.
  return canShowFollowX(pathname, search, null);
}

function read(store: "localStorage" | "sessionStorage", key: string) {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}

/** True while the Christmas game invitation is due on this page; the Follow-on-X popup uses it to stand aside. */
export function gamePopupDue(
  pathname: string,
  search: string,
  edition: "classic" | "christmas" | undefined,
) {
  return canShowGamePopup(
    pathname,
    search,
    edition,
    read("localStorage", GAME_POPUP_PLAYED_KEY),
    read("sessionStorage", GAME_POPUP_SEEN_KEY),
  );
}
