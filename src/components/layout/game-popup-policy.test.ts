import { describe, expect, it } from "vitest";
import { canShowGamePopup, GAME_POPUP_DELAY_MS } from "./game-popup-policy";

describe("Christmas game popup rules", () => {
  it("waits 1.5 seconds like the X popup", () => expect(GAME_POPUP_DELAY_MS).toBe(1500));
  it("shows on the founder's dedication page during the Christmas edition", () =>
    expect(canShowGamePopup("/restore-britain", "", "christmas", null, null)).toBe(true));
  it("never shows on the main site", () => {
    for (const path of ["/", "/games", "/register", "/live/energy", "/small-boats"])
      expect(canShowGamePopup(path, "", "christmas", null, null)).toBe(false);
  });
  it("never shows once the normal game is switched back on", () =>
    expect(canShowGamePopup("/restore-britain", "", "classic", null, null)).toBe(false));
  it("stays away until the edition is known", () =>
    expect(canShowGamePopup("/restore-britain", "", undefined, null, null)).toBe(false));
  it("never returns after Play was pressed", () =>
    expect(canShowGamePopup("/restore-britain", "", "christmas", "true", null)).toBe(false));
  it("shows once per visit", () =>
    expect(canShowGamePopup("/restore-britain", "", "christmas", null, "true")).toBe(false));
  it("is not shown on the game itself", () =>
    expect(canShowGamePopup("/games/aim-high-vote-lowe", "", "christmas", null, null)).toBe(false));
  it("keeps sign-in, advertise, checkout and full-screen pages clear", () => {
    for (const path of [
      "/auth",
      "/advertise",
      "/checkout",
      "/reports",
      "/globe/broadcast",
      "/embed/x",
    ])
      expect(canShowGamePopup(path, "", "christmas", null, null)).toBe(false);
    expect(canShowGamePopup("/rent", "?checkout=done", "christmas", null, null)).toBe(false);
  });
});
