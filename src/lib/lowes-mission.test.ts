import { describe, expect, it } from "vitest";
import {
  EASY_LIVES,
  RECOVERY_TIME,
  LICENCE_AT,
  LICENCE_HIT_POINTS,
  LICENCE_RIP_POINTS,
  LICENCE_WINDOW,
  LICENCE_RIP_TIME,
  licenceEarliestSeconds,
} from "./lowes-mission";
import {
  newGame,
  step,
  stageAt,
  JOURNEY,
  GROUND,
  score,
  PLAYER_X,
  BOSS_HP,
  H,
  BOSS_AT,
  type State,
} from "./lowes-mission";

const near = (s: ReturnType<typeof newGame>) => ({ ...s, y: 200 });

describe("Lowe's Mission", () => {
  it("runs from Downing Street to Manchester", () => {
    expect(stageAt(0).name).toBe("10 Downing Street");
    expect(stageAt(JOURNEY).name).toBe("Manchester");
  });
  it("hitting the ground ends the run", () => {
    expect(step({ ...newGame(), y: GROUND - 5 }, 0.05, false).over).toBe(true);
  });
  it("flying into an MP smashes them instead of ending the run", () => {
    const s = step(
      { ...near(newGame()), flyers: [{ x: PLAYER_X, y: 200, who: "polanski", vy: 0, smashed: 0 }] },
      0.001,
      false,
    );
    expect(s.over).toBe(false);
    expect(s.smashed).toBe(1);
  });
  it("Burnham appears as a boss at each boss point", () => {
    const s = step({ ...near(newGame()), dist: JOURNEY * BOSS_AT[0] }, 0.01, false);
    expect(s.boss?.hp).toBe(BOSS_HP);
  });
  it("the boss takes three hits to beat", () => {
    let s = { ...near(newGame()), bossIndex: 1 } as ReturnType<typeof newGame>;
    let hp = BOSS_HP;
    const by = H / 2 - 40 + Math.sin(3.3 * 1.6) * 120; // mid-lunge position
    for (let i = 0; i < 3; i++) {
      s = step(
        {
          ...s,
          y: by,
          vy: 0,
          boss: { hp, x: PLAYER_X, y: by, t: 3.3, cooldown: 9, invuln: 0, enter: 0, flee: 0 },
        },
        0.001,
        false,
      );
      if (i < 2) expect(s.boss?.hp).toBe(--hp);
    }
    expect(s.boss?.finish).toBeGreaterThan(0); // dazed: FINISH THEM
    expect(s.bossesBeaten).toBe(0);
    for (let i = 0; i < 100 && s.boss; i++) s = step(s, 0.05, false);
    expect(s.boss).toBeNull();
    expect(s.bossesBeaten).toBe(1);
    expect(s.runners).toHaveLength(1); // Burnham runs off for good
  });
  it("can't finish in Manchester while the boss is still standing", () => {
    const s = step(
      {
        ...near(newGame()),
        dist: JOURNEY - 1,
        bossIndex: 3,
        boss: { hp: 3, x: 700, y: 60, t: 0, cooldown: 9, invuln: 0, enter: 0, flee: 0 },
      },
      0.05,
      false,
    );
    expect(s.won).toBe(false);
    const w = step({ ...near(newGame()), dist: JOURNEY - 1, bossIndex: 3 }, 0.05, false);
    expect(w.won).toBe(true);
  });
  it("Burnham runs away after each hit and can't be hit while fleeing", () => {
    const by = H / 2 - 40 + Math.sin(3.3 * 1.6) * 120;
    const s = step(
      {
        ...newGame(),
        y: by,
        bossIndex: 1,
        boss: { hp: 3, x: PLAYER_X, y: by, t: 3.3, cooldown: 9, invuln: 0, enter: 0, flee: 0 },
      },
      0.001,
      false,
    );
    expect(s.boss?.flee).toBeGreaterThan(0);
    const later = step({ ...s, y: 200 }, 1, false);
    expect(later.boss!.x).toBeGreaterThan(PLAYER_X + 300);
    expect(later.boss!.hp).toBe(2);
  });
  it("includes Mahmood, Rayner and Khan as smashable rivals", () => {
    for (const who of ["mahmood", "rayner", "khan", "polanski", "badenoch"] as const) {
      const s = step(
        { ...newGame(), y: 200, flyers: [{ x: PLAYER_X, y: 200, who, vy: 0, smashed: 0 }] },
        0.001,
        false,
      );
      expect(s.smashed).toBe(1);
    }
  });
  it("scores votes 10, smashes 50, bosses 300", () => {
    expect(score({ votes: 2, smashed: 1, bossesBeaten: 1, dist: 0, won: false })).toBe(370);
  });
});

import {
  LEVELS,
  maxPlausibleScore,
  PUNCH_COOLDOWN,
  COL_W as CW,
  GROUND as G,
} from "./lowes-mission";
describe("levels, poppies and power punch", () => {
  it("Burnham takes 2 hits on Easy, 3 on Normal, 4 on Hard", () => {
    expect([LEVELS.easy.bossHp, LEVELS.normal.bossHp, LEVELS.hard.bossHp]).toEqual([2, 3, 4]);
  });
  it("Hard is faster than Normal, Easy slower", () => {
    const d = (lv: "easy" | "normal" | "hard") =>
      step({ ...newGame(1, lv), y: 200 }, 0.01, false).dist;
    expect(d("easy")).toBeLessThan(d("normal"));
    expect(d("hard")).toBeGreaterThan(d("normal"));
  });
  it("poppies are worth 25, votes 10", () => {
    expect(score({ votes: 1, poppies: 1, smashed: 0, bossesBeaten: 0, dist: 0, won: false })).toBe(
      35,
    );
    const s = step(
      { ...newGame(), y: 200, voteList: [{ x: PLAYER_X, y: 200, taken: false, poppy: true }] },
      0.001,
      false,
    );
    expect(s.poppies).toBe(1);
    expect(s.votes).toBe(0);
  });
  it("a power punch smashes through a scandal column instead of ending the run", () => {
    const col = { x: PLAYER_X + 10, gapY: 0, gap: 10, headline: "X" };
    const s = step({ ...newGame(), y: 200, columns: [col] }, 0.001, false, true);
    expect(s.over).toBe(false);
    expect(s.columns).toHaveLength(0);
    expect(s.power).toBe(1);
    expect(s.punchCd).toBeCloseTo(PUNCH_COOLDOWN, 2);
    const again = step({ ...s, columns: [col] }, 0.001, false, true);
    expect(again.over).toBe(true); // still recharging
    void CW;
    void G;
  });
  it("rejects impossible scores", () => {
    expect(maxPlausibleScore("normal", 0)).toBeLessThan(2000);
    expect(maxPlausibleScore("normal", 120)).toBeGreaterThan(5000);
  });
});

describe("red tape", () => {
  const fight = (bossIndex: number) => {
    let s: State = {
      ...newGame(),
      y: 200,
      bossIndex,
      boss: { hp: 3, x: 670, y: 200, t: 0, cooldown: 0, invuln: 0, enter: 0, flee: 0 },
    };
    for (let i = 0; i < 5; i++) s = { ...step(s, 0.01, false), y: 200, vy: 0 };
    return s.tapes.length;
  };
  it("Birdman never throws anything", () => {
    expect(fight(1)).toBe(0);
    expect(fight(2)).toBe(0);
    expect(fight(3)).toBe(0);
  });
  it("only MASTERMIND throws red tape", () => {
    let s: State = {
      ...newGame(),
      y: 200,
      bossIndex: 3,
      boss: {
        hp: 3,
        x: 670,
        y: 200,
        t: 0,
        cooldown: 0,
        invuln: 0,
        enter: 0,
        flee: 0,
        mastermind: true,
      },
    };
    for (let i = 0; i < 5; i++) s = { ...step(s, 0.01, false), y: 200, vy: 0 };
    expect(s.tapes.length).toBeGreaterThan(0);
  });
});

import { RIVALS, RIVAL_NAMES } from "./lowes-mission";
describe("cast", () => {
  it("Farage is out; nicknames are used", () => {
    expect(RIVALS).not.toContain("farage" as never);
    expect(RIVAL_NAMES.polanski).toBe("ZACK BOOBANSKI");
    expect(RIVAL_NAMES.khan).toBe("SADIQ CAN'T");
  });
  const beat = (bossIndex: number, mastermind = false) => {
    const by = H / 2 - 40 + Math.sin(3.3 * 1.6) * 120;
    let s = step(
      {
        ...newGame(),
        y: by,
        bossIndex,
        boss: {
          hp: 1,
          x: PLAYER_X,
          y: by,
          t: 3.3,
          cooldown: 9,
          invuln: 0,
          enter: 0,
          flee: 0,
          mastermind,
        },
      },
      0.001,
      false,
    );
    for (let i = 0; i < 100 && s.boss?.finish !== undefined; i++) s = step(s, 0.05, false); // let the FINISH THEM window run out
    return s;
  };
  it("MASTERMIND appears only after Birdman's third defeat", () => {
    expect(beat(1).boss).toBeNull();
    expect(beat(3).boss?.mastermind).toBe(true);
    const done = beat(3, true);
    expect(done.boss).toBeNull();
    expect(done.bossesBeaten).toBe(1);
  });
});

import { shouldReplace, scoreAllowed, runSeconds, RUN_MAX_SECONDS } from "./arcade.functions";
describe("arcade scores are tied to a server-timed run", () => {
  const start = "2026-11-29T12:00:00.000Z",
    t0 = Date.parse(start);
  it("rejects a top score claimed seconds after the run started", () => {
    expect(scoreAllowed("hard", 100000, start, t0 + 5000)).toBe(false);
    expect(scoreAllowed("hard", 6000, start, t0 + 2000)).toBe(false);
  });
  it("accepts a score that fits how long the run lasted", () => {
    expect(scoreAllowed("hard", 1744, start, t0 + 60_000)).toBe(true);
  });
  it("rejects runs that are too old or start in the future", () => {
    expect(runSeconds(start, t0 + (RUN_MAX_SECONDS + 1) * 1000)).toBeNull();
    expect(runSeconds(start, t0 - 1000)).toBeNull();
  });
});
describe("arcade best per day", () => {
  it("only a higher run replaces today's best", () => {
    expect(shouldReplace(null, 5)).toBe(true);
    expect(shouldReplace(692, 912)).toBe(true);
    expect(shouldReplace(692, 692)).toBe(false);
    expect(shouldReplace(692, 100)).toBe(false);
  });
});

import {
  BONUSES,
  BONUS_IDS,
  bonusSolid,
  bonusY,
  FINISH_TAPS,
  FINISH_TIME,
  ULTRA_BONUS,
  GHOST_SOLID,
  type BonusId,
} from "./lowes-mission";
describe("bonus characters", () => {
  const at = (who: BonusId, t: number): State => ({
    ...newGame(),
    y: bonusY(who, t),
    bonus: { who, x: PLAYER_X + 5, y: bonusY(who, t), t, hit: 0 },
  });
  it("award 150, 250 and 500 points, once each", () => {
    for (const [who, pts] of [
      ["cameron", 150],
      ["blair", 250],
      ["starmer", 500],
    ] as const) {
      let s = step(at(who, 0), 0.001, false);
      expect(s.bonusPoints).toBe(pts);
      expect(s.bonusHits).toBe(1);
      expect(score(s) - score({ ...s, bonusPoints: 0 })).toBe(pts);
      s = step({ ...s, y: s.bonus!.y }, 0.001, false);
      expect(s.bonusPoints).toBe(pts); // not counted twice
      expect(s.over).toBe(false);
    }
  });
  it("Starmer pays the most and cannot be hit while faded", () => {
    expect(Math.max(...BONUS_IDS.map((id) => BONUSES[id].points))).toBe(BONUSES.starmer.points);
    expect(bonusSolid({ who: "starmer", t: GHOST_SOLID + 0.1 })).toBe(false);
    const s = step(at("starmer", GHOST_SOLID + 0.1), 0.001, false);
    expect(s.bonusPoints).toBe(0);
    expect(s.over).toBe(false);
  });
  it("a missed bonus costs nothing and never ends the run", () => {
    let s: State = {
      ...newGame(),
      y: 60,
      bonus: { who: "cameron", x: 40, y: bonusY("cameron", 0), t: 0, hit: 0 },
    };
    const before = score(s);
    for (let i = 0; i < 40; i++)
      s = { ...step(s, 0.03, false), y: 60, vy: 0, columns: [], riots: [], flyers: [] };
    expect(s.bonus).toBeNull();
    expect(s.over).toBe(false);
    expect(s.bonusPoints).toBe(0);
    expect(score(s)).toBeGreaterThanOrEqual(before);
  });
  it("the score limit still rejects impossible scores", () => {
    expect(maxPlausibleScore("hard", 0)).toBeLessThan(2000);
    expect(maxPlausibleScore("hard", 60)).toBeLessThan(15000);
  });
});

describe("FINISH THEM", () => {
  const dazed = (): State => {
    const by = H / 2 - 40 + Math.sin(3.3 * 1.6) * 120;
    return step(
      {
        ...newGame(),
        y: by,
        bossIndex: 1,
        boss: { hp: 1, x: PLAYER_X, y: by, t: 3.3, cooldown: 9, invuln: 0, enter: 0, flee: 0 },
      },
      0.001,
      false,
    );
  };
  it("enough taps in the window land the ultra finisher for 200 bonus points", () => {
    let s = dazed();
    expect(s.boss?.finish).toBe(FINISH_TIME);
    for (let i = 0; i < FINISH_TAPS.normal; i++) s = step(s, 0.05, true);
    expect(s.boss?.ultra).toBeGreaterThan(0);
    for (let i = 0; i < 60 && s.boss; i++) s = step(s, 0.05, false);
    expect(s.boss).toBeNull();
    expect(s.bossesBeaten).toBe(1);
    expect(s.ultras).toBe(1);
    expect(score(s) - score({ ...s, ultras: 0 })).toBe(ULTRA_BONUS);
    expect(s.runners[0]?.ultra).toBe(true);
  });
  it("too few taps still beats the boss, without the bonus, and the run never ends in the window", () => {
    let s = dazed();
    for (let i = 0; i < FINISH_TAPS.normal - 1; i++) s = step(s, 0.05, true);
    for (let i = 0; i < 100 && s.boss; i++) {
      s = step(s, 0.05, false);
      expect(s.over).toBe(false);
    }
    expect(s.bossesBeaten).toBe(1);
    expect(s.ultras).toBe(0);
  });
});

describe("gentler Easy play", () => {
  it("starts Easy with three lives and leaves Normal and Hard with one", () => {
    expect(EASY_LIVES).toBe(3);
    expect(newGame(1, "easy").lives).toBe(3);
    expect(newGame(1, "normal").lives).toBe(1);
    expect(newGame(1, "hard").lives).toBe(1);
  });
  it("slows Easy to 0.70 and widens the additional gap to 60", () => {
    expect(LEVELS.easy.speed).toBe(0.7);
    expect(LEVELS.easy.gap).toBe(60);
    expect([LEVELS.normal.speed, LEVELS.normal.gap, LEVELS.hard.speed, LEVELS.hard.gap]).toEqual([
      1, 0, 1.2, -25,
    ]);
  });
  it("recovers safely twice; the third collision ends Easy", () => {
    let s = newGame(1, "easy");
    for (const lives of [2, 1, 0]) {
      s = step({ ...s, protection: 0, y: GROUND - 5 }, 0.001, false);
      expect(s.lives).toBe(lives);
      expect(s.over).toBe(lives === 0);
      if (lives > 0) {
        expect(s.y).toBe(H / 2);
        expect(s.vy).toBe(0);
        expect(s.protection).toBe(2);
      }
    }
  });
  it("protection lasts two seconds, clears nearby hazards and ignores repeated hits", () => {
    const column = { x: PLAYER_X, gapY: 0, gap: 10, headline: "TEST" };
    let s = step(
      { ...newGame(1, "easy"), y: 200, columns: [column], riots: [{ x: PLAYER_X, h: 80 }] },
      0.001,
      false,
    );
    expect(RECOVERY_TIME).toBe(2);
    expect(s.columns).toHaveLength(0);
    expect(s.riots).toHaveLength(0);
    s = step({ ...s, columns: [column], y: 200 }, 0.5, false);
    expect(s.lives).toBe(2);
    expect(s.protection).toBe(1.5);
    for (let i = 0; i < 150; i++)
      s = step({ ...s, columns: [], riots: [], y: 200, vy: 0 }, 0.01, false);
    expect(s.protection).toBe(0);
    expect(s.lives).toBe(2);
  });
  it("Normal and Hard still end on the first collision", () => {
    for (const d of ["normal", "hard"] as const)
      expect(step({ ...newGame(1, d), y: GROUND - 5 }, 0.001, false).over).toBe(true);
  });
});

describe("TV Licence collectors", () => {
  const contact = (): State => ({
    ...newGame(),
    y: H / 2,
    licence: { x: PLAYER_X + 5, y: H / 2, t: 0 },
  });
  it("spawns exactly two optional encounters at 600 and 1700 in London", () => {
    expect(LICENCE_AT).toEqual([600, 1700]);
    let s = step({ ...newGame(), dist: 600, y: 200 }, 0.001, false);
    expect(s.licence).not.toBeNull();
    expect(s.licenceIndex).toBe(1);
    s = step({ ...s, dist: 1700, licence: null }, 0.001, false);
    expect(s.licenceIndex).toBe(2);
    expect(s.licence).not.toBeNull();
    s = step({ ...s, dist: 2000, licence: null }, 0.001, false);
    expect(s.licence).toBeNull();
  });
  it("a hit earns 100 once and a follow-up rip earns 200 once", () => {
    let s = step(contact(), 0.001, false);
    expect(LICENCE_HIT_POINTS).toBe(100);
    expect(LICENCE_RIP_POINTS).toBe(200);
    expect(s.licenceHits).toBe(1);
    expect(s.licence?.finish).toBe(LICENCE_WINDOW);
    const dist = s.dist;
    s = step(s, 0.05, true);
    expect(s.licenceRips).toBe(1);
    expect(s.licence?.rip).toBe(LICENCE_RIP_TIME);
    s = step(s, 0.05, true);
    expect(s.licenceHits).toBe(1);
    expect(s.licenceRips).toBe(1);
    expect(s.dist).toBe(dist);
    expect(score(s) - score({ ...s, licenceHits: 0, licenceRips: 0 })).toBe(300);
    s = step(s, LICENCE_RIP_TIME, false);
    expect(s.licence).toBeNull();
    expect(s.protection).toBe(2);
    expect(s.over).toBe(false);
  });
  it("an ignored rip prompt times out without the 200-point reward", () => {
    let s = step(contact(), 0.001, false);
    s = step(s, LICENCE_WINDOW, false);
    expect(s.licence).toBeNull();
    expect(s.licenceHits).toBe(1);
    expect(s.licenceRips).toBe(0);
    expect(s.over).toBe(false);
  });
  it("missing a collector costs no life or points", () => {
    const s = step({ ...newGame(), y: 200, licence: { x: -89, y: 200, t: 0 } }, 0.01, false);
    expect(s.licence).toBeNull();
    expect(s.lives).toBe(1);
    expect(s.licenceHits).toBe(0);
    expect(s.over).toBe(false);
  });
  it("never overlaps a boss fight or appears outside the London opening", () => {
    const s = step(
      { ...newGame(), dist: JOURNEY * BOSS_AT[0], y: 200, licence: { x: 600, y: 200, t: 0 } },
      0.001,
      false,
    );
    expect(s.boss).not.toBeNull();
    expect(s.licence).toBeNull();
    expect(
      step({ ...newGame(), dist: JOURNEY * 0.3, bossIndex: 2, y: 200 }, 0.001, false).licence,
    ).toBeNull();
  });
  it("keeps Starmer the highest single-character reward", () => {
    expect(LICENCE_HIT_POINTS + LICENCE_RIP_POINTS).toBeLessThan(BONUSES.starmer.points);
  });
  it("only adds score allowance after each encounter can be reached", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (const at of LICENCE_AT) {
        const earliest = licenceEarliestSeconds(d, at);
        expect(earliest).toBeGreaterThan(1);
        // The known baseline changes at most 600 in one second (bonus/ultra thresholds).
        expect(
          maxPlausibleScore(d, earliest) - maxPlausibleScore(d, earliest - 1),
        ).toBeGreaterThanOrEqual(300);
      }
    }
    expect(
      scoreAllowed("hard", 100000, "2026-11-29T12:00:00Z", Date.parse("2026-11-29T12:00:05Z")),
    ).toBe(false);
  });
});

import { PRESENT_POINTS, MIN_SPAWN_GAP } from "./lowes-mission";
describe("Christmas edition", () => {
  const run = (festive: boolean) => {
    let s = newGame(7, "easy", festive);
    for (let i = 0; i < 400 && !s.over; i++)
      s = step({ ...s, y: 200, vy: 0, protection: 1 }, 0.03, false);
    return s;
  };
  it("presents appear only in the Christmas edition", () => {
    expect(run(true).voteList.some((v) => v.gift) || run(true).presents > 0).toBe(true);
    const normal = run(false);
    expect(normal.voteList.some((v) => v.gift)).toBe(false);
    expect(normal.presents).toBe(0);
  });
  it("a present is an extra reward worth 40 points", () => {
    expect(PRESENT_POINTS).toBe(40);
    const s = step(
      {
        ...newGame(1, "normal", true),
        y: 200,
        voteList: [{ x: PLAYER_X, y: 200, taken: false, gift: true }],
      },
      0.001,
      false,
    );
    expect(s.presents).toBe(1);
    expect(s.votes).toBe(0);
    expect(score(s) - score({ ...s, presents: 0 })).toBe(40);
  });
  it("switching back to the normal game leaves the normal score limit unchanged", () => {
    expect(maxPlausibleScore("hard", 60)).toBe(maxPlausibleScore("hard", 60, false));
    expect(maxPlausibleScore("hard", 60, true)).toBeGreaterThan(maxPlausibleScore("hard", 60));
    // at most one present per column
    expect(
      maxPlausibleScore("normal", 60, true) - maxPlausibleScore("normal", 60),
    ).toBeLessThanOrEqual((Math.ceil((60 * 230 * 1.35) / MIN_SPAWN_GAP) + 2) * 40);
  });
});

import {
  DIFFICULTIES as PLAYABLE,
  levelAt,
  bossHpFor,
  finishTaps,
  OPENING,
  EASY_UNTIL,
  MEDIUM_AT,
  LEVELS as LV,
} from "./lowes-mission";
describe("single-level game: starts very easy, then medium, then hard", () => {
  it("offers one level only", () => expect(PLAYABLE).toEqual(["journey"]));
  it("opens easier than the old Easy level and stays that way for the first 45% of the journey", () => {
    expect(OPENING.speed).toBeLessThan(LV.easy.speed);
    expect(OPENING.gap).toBeGreaterThan(LV.easy.gap);
    expect(EASY_UNTIL).toBe(0.45);
    for (const p of [0, 0.1, 0.3, 0.45]) expect(levelAt(p)).toEqual(OPENING);
  });
  it("reaches Normal at 75% and Hard at the end", () => {
    expect(MEDIUM_AT).toBe(0.75);
    expect(levelAt(0.75).speed).toBeCloseTo(LV.normal.speed);
    expect(levelAt(0.75).gap).toBeCloseTo(LV.normal.gap);
    expect(levelAt(1).speed).toBeCloseTo(LV.hard.speed);
    expect(levelAt(1).gap).toBeCloseTo(LV.hard.gap);
  });
  it("rises smoothly, never in a sudden jump", () => {
    let prev = levelAt(0);
    for (let p = 0.01; p <= 1.0001; p += 0.01) {
      const l = levelAt(p);
      expect(l.speed).toBeGreaterThanOrEqual(prev.speed - 1e-9);
      expect(l.speed - prev.speed).toBeLessThan(0.02);
      expect(prev.gap - l.gap).toBeLessThan(4);
      prev = l;
    }
  });
  it("gives three lives for the whole run", () => expect(newGame(1, "journey").lives).toBe(3));
  it("toughens the bosses one by one", () => {
    expect([0, 1, 2, 3].map((i) => bossHpFor("journey", i))).toEqual([2, 3, 4, 4]);
    expect([0, 1, 2].map((n) => finishTaps("journey", n))).toEqual([6, 8, 10]);
  });
  it("flies the opening at the gentle speed", () => {
    const a = step({ ...newGame(1, "journey"), y: 200 }, 0.01, false),
      b = step({ ...newGame(1, "easy"), y: 200 }, 0.01, false);
    expect(a.dist).toBeLessThan(b.dist);
    expect(a.dist).toBeCloseTo(230 * 0.6 * 0.01, 3);
  });
  it("still rejects impossible scores on the single level", () => {
    expect(
      scoreAllowed("journey", 100000, "2026-11-29T12:00:00Z", Date.parse("2026-11-29T12:00:05Z")),
    ).toBe(false);
    expect(
      scoreAllowed("journey", 1500, "2026-11-29T12:00:00Z", Date.parse("2026-11-29T12:03:00Z")),
    ).toBe(true);
  });
});
