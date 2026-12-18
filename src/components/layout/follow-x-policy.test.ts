import { describe, expect, it } from "vitest";
import { canShowFollowX, FOLLOW_X_DELAY_MS } from "./follow-x-policy";

describe("follow-on-X popup rules", () => {
  it("waits 1.5 seconds", () => expect(FOLLOW_X_DELAY_MS).toBe(1500));
  it("allows ordinary pages", () => expect(canShowFollowX("/games", "", null)).toBe(true));
  it("stays off the broadcast home page and broadcast addresses", () => {
    for (const path of ["/", "/globe/broadcast", "/s/acme/broadcast"])
      expect(canShowFollowX(path, "", null)).toBe(false);
  });
  it("never shows after Follow was clicked", () =>
    expect(canShowFollowX("/games", "", "true")).toBe(false));
  it("excludes advertise", () => expect(canShowFollowX("/advertise", "", null)).toBe(false));
  it("excludes sign-in pages", () => {
    for (const path of ["/auth", "/sign-in", "/login"])
      expect(canShowFollowX(path, "", null)).toBe(false);
  });
  it("excludes checkout pages and returns", () => {
    for (const path of [
      "/checkout",
      "/rent/checkout",
      "/reports",
      "/rent/dashboard",
      "/sponsor-dashboard",
    ])
      expect(canShowFollowX(path, "", null)).toBe(false);
    expect(canShowFollowX("/rent", "?checkout=done", null)).toBe(false);
  });
  it("never covers a full-screen broadcast page", () => {
    expect(canShowFollowX("/live/energy/broadcast", "", null)).toBe(false);
    expect(canShowFollowX("/live/energy", "", null)).toBe(true);
  });
});
