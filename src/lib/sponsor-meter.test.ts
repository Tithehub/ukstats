import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  cleanCounts,
  declaresAutomation,
  IMPRESSION_MS,
  MAX_SHOWN_PER_SEND,
  startWatch,
  summarise,
  watchStep,
} from "./sponsor-meter";
import {
  cardLineup,
  cleanPromoChoice,
  DEFAULT_PROMOS,
  promoCards,
  PROMO_SPECS,
} from "./live/broadcast-promos";
import { parseYoutubeFigures } from "./commercial-settings";
import { REPORT_PRICES } from "./reports";

const ID = "3f2a1c9e-1b2d-4c3e-8f4a-5b6c7d8e9f01";
const see = (id = ID, onScreen = true, tabVisible = true) => ({ id, onScreen, tabVisible });

describe("sponsor impression rule", () => {
  it("counts a card once after two seconds fully on screen in a visible tab", () => {
    let s = startWatch();
    const counted: (string | null)[] = [];
    for (const t of [0, 500, 1000, 1500, 2000, 2500, 3000, 9000]) {
      const r = watchStep(s, t, see());
      s = r.state;
      counted.push(r.count);
    }
    expect(counted.filter(Boolean)).toEqual([ID]);
    expect(IMPRESSION_MS).toBe(2000);
  });
  it("does not count a hidden tab or a card outside the window, and restarts the two seconds", () => {
    let s = startWatch();
    for (const t of [0, 1000, 5000, 60000]) s = watchStep(s, t, see(ID, true, false)).state;
    expect(s.counted).toBe(false);
    s = watchStep(s, 60500, see(ID, false, true)).state;
    s = watchStep(s, 61000, see()).state; // seen again: the clock starts here
    expect(watchStep(s, 62500, see()).count).toBeNull();
    expect(watchStep(s, 63000, see()).count).toBe(ID);
  });
  it("counts the same sponsor again only after another card has taken its place", () => {
    let s = startWatch();
    let n = 0;
    const run = (id: string, from: number) => {
      for (let t = from; t <= from + 4000; t += 500) {
        const r = watchStep(s, t, see(id));
        s = r.state;
        if (r.count === ID) n++;
      }
    };
    run(ID, 0);
    run("promo-rent", 5000);
    run(ID, 10000);
    expect(n).toBe(2);
  });
});

describe("sponsor counts sent by a browser", () => {
  it("drops unknown shapes, promotion cards and unknown placements, and caps inflated counts", () => {
    const rows = cleanCounts([
      { sponsor_id: ID, placement: "home-broadcast", shown: 9999, clicks: 500 },
      { sponsor_id: "promo-rent", placement: "home-broadcast", shown: 1, clicks: 0 },
      { sponsor_id: ID, placement: "obs-output", shown: 1, clicks: 0 },
      { sponsor_id: ID, placement: "strip", shown: -4, clicks: 0 },
      "nonsense",
      null,
    ]);
    expect(rows).toEqual([
      { sponsor_id: ID, placement: "home-broadcast", shown: MAX_SHOWN_PER_SEND, clicks: 3 },
    ]);
    expect(cleanCounts({ rows: 1 })).toEqual([]);
  });
  it("leaves out browsers that declare automation, without looking at country or device", () => {
    expect(declaresAutomation("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(declaresAutomation("Mozilla/5.0 HeadlessChrome/120")).toBe(true);
    expect(declaresAutomation("")).toBe(true);
    expect(
      declaresAutomation(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1",
      ),
    ).toBe(false);
    expect(
      declaresAutomation(
        "Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 Chrome/85 TV Safari/537.36",
      ),
    ).toBe(false);
  });
  it("gives a click rate only when there are displays to divide by", () => {
    expect(
      summarise([{ day: "2026-12-14", placement: "strip", shown: 0, clicks: 2 }]).rate,
    ).toBeNull();
    const s = summarise([
      { day: "2026-12-14", placement: "home-broadcast", shown: 200, clicks: 3 },
      { day: "2026-12-15", placement: "banner", shown: 0, clicks: 1 },
    ]);
    expect([s.shown, s.clicks, s.rate, s.first, s.last, s.daysWithResults]).toEqual([
      200,
      4,
      0.02,
      "2026-12-14",
      "2026-12-15",
      2,
    ]);
  });
});

describe("UKStats promotion cards", () => {
  it("never take a paying sponsor's place and new cards start switched off", () => {
    const pay = Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, kind: "paying" }));
    const all = promoCards(
      "economy",
      PROMO_SPECS.map((p) => p.id),
    );
    expect(cardLineup(pay, undefined, all).sponsors).toHaveLength(6);
    expect(cardLineup(pay, undefined, all).promos.map((p) => p.id)).toEqual(["promo-sponsor"]);
    expect(DEFAULT_PROMOS).toEqual(["promo-sponsor", "promo-rent", "promo-reports"]);
  });
  it("keeps the sponsorship call on whatever is saved, and ignores cards that do not exist", () => {
    expect(cleanPromoChoice(["promo-api", "made-up"])).toEqual(["promo-sponsor", "promo-api"]);
    expect(cleanPromoChoice("x")).toEqual(DEFAULT_PROMOS);
  });
  it("gives each LIVE channel its own campaign code", () => {
    expect(promoCards("economy")[0]?.qr).toBe("https://ukstats.co.uk/advertise?ref=live_economy");
    expect(promoCards("energy")[1]?.qr).toBe("https://ukstats.co.uk/rent?ref=live_energy");
  });
});

describe("YouTube figures typed in by an administrator", () => {
  const now = "2026-12-14T10:00:00.000Z";
  it("needs a real, past period and at least one figure; blanks stay not entered", () => {
    expect(
      parseYoutubeFigures(
        { from: "2026-11-01", to: "2026-11-30", views: 1200, watchHours: null },
        now,
      ),
    ).toMatchObject({ views: 1200, watchHours: null, subscribers: null, enteredAt: now });
    expect(parseYoutubeFigures({ from: "2026-11-01", to: "2026-11-30" }, now)).toBeNull();
    expect(parseYoutubeFigures({ from: "2026-12-01", to: "2026-12-31", views: 5 }, now)).toBeNull();
    expect(parseYoutubeFigures({ from: "2026-11-30", to: "2026-11-01", views: 5 }, now)).toBeNull();
    expect(
      parseYoutubeFigures({ from: "2026-11-01", to: "2026-11-30", views: -3 }, now),
    ).toBeNull();
  });
});

describe("report price wording", () => {
  it("is 75p a day and no page types a different starting price", () => {
    expect(REPORT_PRICES.report_combined_daily.pence).toBe(75);
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f) && !/\.test\./.test(f)) files.push(p);
      }
    };
    walk("src/routes");
    walk("src/components");
    const wrong = files.filter((f) =>
      /reports?[^.\n]{0,40}from £1\b(?!\d)/i.test(readFileSync(f, "utf8")),
    );
    expect(wrong).toEqual([]);
  });
});
