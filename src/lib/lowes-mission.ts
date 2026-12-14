// Pure game logic for Lowe's Mission (parody arcade game). No statistics involved.
export const W = 800,
  H = 450,
  GROUND = 410;
export const GRAVITY = 1700,
  FLAP = -500,
  SPEED = 230,
  PLAYER_X = 170,
  PLAYER_R = 20;
/** Length of the whole flight. Lengthened for the single-level game so a full run, and its gentle opening, lasts longer. */
export const JOURNEY = 36000;
export const STAGES = [
  { at: 0, name: "10 Downing Street", bg: 0 },
  { at: 0.15, name: "Watford", bg: 0 },
  { at: 0.3, name: "Milton Keynes", bg: 1 },
  { at: 0.5, name: "Birmingham", bg: 1 },
  { at: 0.7, name: "Stoke", bg: 1 },
  { at: 0.85, name: "Manchester", bg: 2 },
] as const;
export const BOSS_AT = [0.15, 0.5, 0.85] as const;
export const BOSS_HP = 3,
  BOSS_X = W - 130,
  BOSS_R = 55;
export const HEADLINES = [
  "EXPENSES ROW",
  "U-TURN!",
  "LEAKED MEMO",
  "DONOR DINNER",
  "WHO PAID?",
  "SLEAZE PROBE",
  "PARTY-GATE 2",
];
export const RIVALS = ["badenoch", "mahmood", "rayner", "khan", "polanski"] as const;
export type Rival = (typeof RIVALS)[number];
export const RIVAL_NAMES: Record<Rival, string> = {
  badenoch: "KEMI HAD ENOUGH",
  mahmood: "BANANA MAHMOOD",
  rayner: "ANGELA RAVER",
  khan: "SADIQ CAN'T",
  polanski: "ZACK BOOBANSKI",
};
export const HERO_NAME = "RUPERT AIM HIGH VOTE LOWE",
  BOSS_NAME = "ANDY BIRDMAN",
  FINAL_BOSS_NAME = "MASTERMIND";

/** Bonus characters: semi-bosses that only ever award points. They never hurt the player and a miss costs nothing. */
export const BONUSES = {
  cameron: { name: "LITTLE PIG CAMERON", points: 150, r: 30, speed: 110, weight: 5 },
  blair: { name: "TONY THE DEVIL", points: 250, r: 32, speed: 170, weight: 3 },
  starmer: { name: "GHOST OF STARMER", points: 500, r: 24, speed: 270, weight: 2 },
} as const;
export type BonusId = keyof typeof BONUSES;
export const BONUS_IDS = Object.keys(BONUSES) as BonusId[];
export type Bonus = { who: BonusId; x: number; y: number; t: number; hit: number };
/** The ghost can only be hit while solid; he fades out for part of every cycle. */
export const GHOST_CYCLE = 1.6,
  GHOST_SOLID = 0.9;
export function bonusSolid(b: Pick<Bonus, "who" | "t">) {
  return b.who !== "starmer" || b.t % GHOST_CYCLE < GHOST_SOLID;
}
export function bonusY(who: BonusId, t: number) {
  if (who === "cameron") return GROUND - 95 + Math.sin(t * 6) * 12; // trots along low
  if (who === "blair") return H / 2 - 20 + Math.sin(t * 2.2) * 110; // swoops in a wave
  const z = (t * 0.9) % 1;
  return 70 + (z < 0.5 ? z * 2 : 2 - z * 2) * (GROUND - 190); // fast zig-zag
}
/** FINISH THEM: a beaten boss is dazed for a few seconds; tapping fast enough powers up an ultra finishing move. */
export const FINISH_TIME = 4,
  ULTRA_TIME = 1.4,
  ULTRA_BONUS = 200;
export const FINISH_TAPS: Record<"easy" | "normal" | "hard", number> = {
  easy: 6,
  normal: 8,
  hard: 10,
};
/** Taps needed to charge the ultra move. The single-level game asks for more at each boss. */
export function finishTaps(d: Difficulty, bossesBeaten: number) {
  return d === "journey" ? ([6, 8, 10][bossesBeaten] ?? 10) : FINISH_TAPS[d];
}

export const EASY_LIVES = 3,
  RECOVERY_TIME = 2;
export const LICENCE_AT = [600, 1700] as const;
export const LICENCE_HIT_POINTS = 100,
  LICENCE_RIP_POINTS = 200,
  LICENCE_WINDOW = 2.5,
  LICENCE_RIP_TIME = 1.2;
export const LICENCE_SPEED = 45,
  LICENCE_R = 30;
export type LicenceCollector = { x: number; y: number; t: number; finish?: number; rip?: number };
/** Earliest possible hit, using maximum London speed and full punch reach, rounded down for the server's whole-second clock. */
export function licenceEarliestSeconds(d: Difficulty, at: number) {
  const speed = SPEED * openingSpeed(d) * (1 + BOSS_AT[0] * 0.35);
  const approach = W + 60 - PLAYER_X - PLAYER_R - PUNCH_REACH - LICENCE_R;
  return Math.floor(at / speed + approach / (speed + LICENCE_SPEED));
}

/** "journey" is the one game players now get: it starts very easy and hardens with distance. Easy, Normal and Hard are the earlier fixed levels, kept so their saved boards still read correctly. */
export type Difficulty = "journey" | "easy" | "normal" | "hard";
/** Levels a new run may be started on. */
export const DIFFICULTIES: Difficulty[] = ["journey"];
export const EARLIER_LEVELS = ["easy", "normal", "hard"] as const;
export type Level = {
  label: string;
  speed: number;
  gap: number;
  rival: number;
  bossHp: number;
  tape: number;
};
export const LEVELS: Record<Difficulty, Level> = {
  // Only the label is read for "journey"; its real settings come from levelAt().
  journey: { label: "One level", speed: 1, gap: 0, rival: 1, bossHp: 3, tape: 1 },
  easy: { label: "Easy", speed: 0.7, gap: 60, rival: 1.25, bossHp: 2, tape: 1.5 },
  normal: { label: "Normal", speed: 1, gap: 0, rival: 1, bossHp: 3, tape: 1 },
  hard: { label: "Hard", speed: 1.2, gap: -25, rival: 0.75, bossHp: 4, tape: 0.7 },
};
/** The single-level ramp: a long very easy opening, then a smooth climb to Normal, then to Hard. */
export const OPENING: Level = {
  label: "Opening",
  speed: 0.6,
  gap: 80,
  rival: 1.5,
  bossHp: 2,
  tape: 1.5,
};
export const EASY_UNTIL = 0.45,
  MEDIUM_AT = 0.75;
const mix = (a: Level, b: Level, k: number): Level => ({
  label: b.label,
  speed: a.speed + (b.speed - a.speed) * k,
  gap: a.gap + (b.gap - a.gap) * k,
  rival: a.rival + (b.rival - a.rival) * k,
  bossHp: b.bossHp,
  tape: a.tape + (b.tape - a.tape) * k,
});
/** Settings for the single-level game at a point (0 to 1) along the journey. */
export function levelAt(p: number): Level {
  const t = Math.max(0, Math.min(1, p));
  if (t <= EASY_UNTIL) return OPENING;
  if (t <= MEDIUM_AT)
    return mix(OPENING, LEVELS.normal, (t - EASY_UNTIL) / (MEDIUM_AT - EASY_UNTIL));
  return mix(LEVELS.normal, LEVELS.hard, (t - MEDIUM_AT) / (1 - MEDIUM_AT));
}
export function levelFor(d: Difficulty, p: number): Level {
  return d === "journey" ? levelAt(p) : LEVELS[d];
}
/** Hits each boss takes: the single-level game toughens them one by one. */
export function bossHpFor(d: Difficulty, index: number) {
  return d === "journey" ? ([2, 3, 4][index] ?? 4) : LEVELS[d].bossHp;
}
/** Slowest and fastest speed settings a level can reach, for the score checks. */
export function openingSpeed(d: Difficulty) {
  return d === "journey" ? OPENING.speed : LEVELS[d].speed;
}
export function topSpeed(d: Difficulty) {
  return d === "journey" ? LEVELS.hard.speed : LEVELS[d].speed;
}
export function livesFor(d: Difficulty) {
  return d === "journey" || d === "easy" ? EASY_LIVES : 1;
}
/** Christmas edition: presents are extra pick-ups that only exist while the festive edition is on. */
export const PRESENT_POINTS = 40,
  PRESENT_CHANCE = 0.6;
/** Columns are never closer together than this, and each brings at most one present. */
export const MIN_SPAWN_GAP = 270;
export const PUNCH_TIME = 0.35,
  PUNCH_COOLDOWN = 3,
  PUNCH_REACH = 26;
/** Generous upper bound for a genuine run; anything higher is rejected by the leaderboard. */
export function maxPlausibleScore(d: Difficulty, seconds: number, festive = false) {
  const secs = Math.max(0, Math.min(seconds, 900));
  // Bonus characters appear at most once every 2,600 of distance and ultra finishers need a boss fight, so both allowances grow with the length of the run.
  const bonuses = Math.min(9, Math.floor((secs * 400) / 2600)) * BONUSES.starmer.points;
  const ultras = Math.min(4, Math.floor(secs / 15)) * ULTRA_BONUS;
  const licences =
    LICENCE_AT.filter((at) => secs >= licenceEarliestSeconds(d, at)).length *
    (LICENCE_HIT_POINTS + LICENCE_RIP_POINTS);
  const presents = festive
    ? (Math.floor((secs * SPEED * topSpeed(d) * 1.35) / MIN_SPAWN_GAP) + 2) * PRESENT_POINTS
    : 0;
  return (
    Math.floor(secs * (70 + topSpeed(d) * 20)) +
    4 * 300 +
    500 +
    200 +
    bonuses +
    ultras +
    licences +
    presents
  );
}
export type Column = { x: number; gapY: number; gap: number; headline: string };
export type Riot = { x: number; h: number };
export type Vote = { x: number; y: number; taken: boolean; poppy?: boolean; gift?: boolean };
export type Flyer = { x: number; y: number; who: Rival; vy: number; smashed: number };
export type Tape = { x: number; y: number; vy: number };
export const FLEE_TIME = 2.2;
export type Boss = {
  hp: number;
  x: number;
  y: number;
  t: number;
  cooldown: number;
  invuln: number;
  enter: number;
  flee: number;
  /** Hits he started with, for the health bar. */ max?: number;
  mastermind?: boolean;
  /** Seconds left of the FINISH THEM window. */ finish?: number;
  /** Ultra power-up, 0 to 1. */ charge?: number;
  /** Seconds left of the ultra finisher animation. */ ultra?: number;
};
export type Runner = { x: number; y: number; t: number; mastermind?: boolean; ultra?: boolean };
export type State = {
  y: number;
  vy: number;
  dist: number;
  votes: number;
  poppies: number;
  smashed: number;
  power: number;
  bossesBeaten: number;
  difficulty: Difficulty;
  punch: number;
  punchCd: number;
  over: boolean;
  won: boolean;
  cause: string;
  columns: Column[];
  riots: Riot[];
  voteList: Vote[];
  flyers: Flyer[];
  tapes: Tape[];
  boss: Boss | null;
  runners: Runner[];
  bossIndex: number;
  nextSpawn: number;
  nextRival: number;
  seed: number;
  bonus: Bonus | null;
  nextBonus: number;
  bonusPoints: number;
  bonusHits: number;
  ultras: number;
  lives: number;
  protection: number;
  licence: LicenceCollector | null;
  licenceIndex: number;
  licenceHits: number;
  licenceRips: number;
  /** Christmas edition on for this run. */ festive: boolean;
  presents: number;
};

export function rng(seed: number) {
  const s = (seed * 1103515245 + 12345) % 2147483648;
  return [s, s / 2147483648] as const;
}

export function newGame(seed = 1, difficulty: Difficulty = "normal", festive = false): State {
  return {
    y: H / 2,
    vy: 0,
    dist: 0,
    votes: 0,
    poppies: 0,
    smashed: 0,
    power: 0,
    difficulty,
    punch: 0,
    punchCd: 0,
    bossesBeaten: 0,
    over: false,
    won: false,
    cause: "",
    columns: [],
    riots: [],
    voteList: [],
    flyers: [],
    tapes: [],
    boss: null,
    runners: [],
    bossIndex: 0,
    nextSpawn: 500,
    nextRival: 1400,
    seed,
    bonus: null,
    nextBonus: 2200,
    bonusPoints: 0,
    bonusHits: 0,
    ultras: 0,
    lives: livesFor(difficulty),
    protection: 0,
    licence: null,
    licenceIndex: 0,
    licenceHits: 0,
    licenceRips: 0,
    festive,
    presents: 0,
  };
}

export function progress(dist: number) {
  return Math.min(1, dist / JOURNEY);
}
export function stageAt(dist: number) {
  const p = progress(dist);
  let s: (typeof STAGES)[number] = STAGES[0];
  for (const st of STAGES) if (p >= st.at) s = st;
  return s;
}
export function score(
  s: Pick<State, "votes" | "smashed" | "bossesBeaten" | "dist" | "won"> & {
    poppies?: number;
    power?: number;
    bonusPoints?: number;
    ultras?: number;
    licenceHits?: number;
    licenceRips?: number;
    presents?: number;
  },
) {
  return (
    s.votes * 10 +
    (s.poppies ?? 0) * 25 +
    s.smashed * 50 +
    (s.power ?? 0) * 50 +
    s.bossesBeaten * 300 +
    Math.floor(s.dist / 100) +
    (s.won ? 500 : 0) +
    (s.bonusPoints ?? 0) +
    (s.ultras ?? 0) * ULTRA_BONUS +
    (s.licenceHits ?? 0) * LICENCE_HIT_POINTS +
    (s.licenceRips ?? 0) * LICENCE_RIP_POINTS +
    (s.presents ?? 0) * PRESENT_POINTS
  );
}
export function hitsBox(
  cx: number,
  cy: number,
  r: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const nx = Math.max(x, Math.min(cx, x + w)),
    ny = Math.max(y, Math.min(cy, y + h));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
}

export const COL_W = 70;
export function step(s: State, dt: number, flap: boolean, punch = false): State {
  if (s.over) return s;
  const D = s.difficulty ?? "normal";
  const L = levelFor(D, progress(s.dist));
  const n: State = {
    ...s,
    columns: [...s.columns],
    riots: [...s.riots],
    voteList: [...s.voteList],
    flyers: [...s.flyers],
    tapes: [...s.tapes],
    runners: s.runners
      .map((r) => ({
        ...r,
        x: r.x + (r.ultra ? 620 : 420) * dt,
        y: r.y - (r.ultra ? 520 * dt : 0),
        t: r.t + dt,
      }))
      .filter((r) => r.x < W + 200),
    boss: s.boss ? { ...s.boss } : null,
    bonus: s.bonus ? { ...s.bonus } : null,
    licence: s.licence ? { ...s.licence } : null,
  };
  const safeResume = () => {
    n.y = H / 2;
    n.vy = 0;
    n.protection = RECOVERY_TIME;
    n.columns = n.columns.filter((c) => c.x > PLAYER_X + 240);
    n.riots = n.riots.filter((r) => r.x > PLAYER_X + 240);
    n.tapes = [];
  };
  const damage = (cause: string) => {
    n.lives = Math.max(0, n.lives - 1);
    if (n.lives === 0) {
      n.over = true;
      n.cause = cause;
    } else safeResume();
  };
  // A collector hit opens a protected, optional paper-ripping move. No extra reward on timeout.
  if (n.licence && n.licence.finish !== undefined) {
    const c = n.licence;
    c.t += dt;
    n.vy = 0;
    n.y += (H / 2 - n.y) * Math.min(1, dt * 6);
    if (c.rip !== undefined) {
      c.rip = Math.max(0, c.rip - dt);
      if (c.rip === 0) {
        n.licence = null;
        safeResume();
      }
    } else if (flap || punch) {
      n.licenceRips++;
      c.rip = LICENCE_RIP_TIME;
    } else {
      c.finish = Math.max(0, (c.finish ?? 0) - dt);
      if (c.finish === 0) {
        n.licence = null;
        safeResume();
      }
    }
    return n;
  }
  n.protection = Math.max(0, n.protection - dt);
  // FINISH THEM: the world holds still while the hero powers up (or the window runs out).
  if (n.boss && n.boss.finish !== undefined) {
    const b = n.boss;
    b.t += dt;
    n.vy = 0;
    n.y += (H / 2 - n.y) * Math.min(1, dt * 6);
    n.punch = 0;
    const done = (ultra: boolean) => {
      n.bossesBeaten++;
      if (ultra) n.ultras++;
      const last = !b.mastermind && n.bossIndex === BOSS_AT.length;
      n.runners.push({ x: b.x, y: b.y, t: 0, mastermind: !!b.mastermind, ultra });
      n.boss = last
        ? {
            hp: bossHpFor(D, BOSS_AT.length),
            max: bossHpFor(D, BOSS_AT.length),
            x: BOSS_X,
            y: H / 2,
            t: 0,
            cooldown: 1.5,
            invuln: 0,
            enter: 1,
            flee: 0,
            mastermind: true,
          }
        : null;
      n.vy = FLAP * 0.8;
    };
    if ((b.ultra ?? 0) > 0) {
      b.ultra = (b.ultra ?? 0) - dt;
      if (b.ultra <= 0) done(true);
      return n;
    }
    if (flap || punch) b.charge = Math.min(1, (b.charge ?? 0) + 1 / finishTaps(D, n.bossesBeaten));
    if ((b.charge ?? 0) >= 1) {
      b.ultra = ULTRA_TIME;
      return n;
    }
    b.finish = (b.finish ?? 0) - dt;
    if (b.finish <= 0) done(false);
    return n;
  }
  if (flap) n.vy = FLAP;
  n.punch = Math.max(0, n.punch - dt);
  n.punchCd = Math.max(0, n.punchCd - dt);
  if (punch && n.punchCd === 0) {
    n.punch = PUNCH_TIME;
    n.punchCd = PUNCH_COOLDOWN;
  }
  const reach = PLAYER_R + (n.punch > 0 ? PUNCH_REACH : 0);
  n.vy += GRAVITY * dt;
  n.y += n.vy * dt;
  const dx = SPEED * L.speed * (1 + progress(n.dist) * 0.35) * dt;
  n.dist = Math.min(n.dist + dx, n.boss ? JOURNEY - 1 : JOURNEY);
  if (n.dist >= JOURNEY && !n.boss) {
    n.over = true;
    n.won = true;
    n.cause = "Mission complete — welcome to Manchester!";
    return n;
  }
  const t = progress(n.dist);
  let r: number;
  // boss arrival
  const nextBoss = BOSS_AT[n.bossIndex];
  if (!n.boss && nextBoss !== undefined && t >= nextBoss) {
    n.boss = {
      hp: bossHpFor(D, n.bossIndex),
      max: bossHpFor(D, n.bossIndex),
      x: BOSS_X,
      y: H / 2,
      t: 0,
      cooldown: 1.2,
      invuln: 0,
      enter: 1,
      flee: 0,
    };
    n.bossIndex++;
  }
  if (n.boss) {
    const b = n.boss;
    b.flee = Math.max(0, b.flee - dt);
    b.t += dt;
    b.enter = Math.max(0, b.enter - dt);
    b.invuln = Math.max(0, b.invuln - dt);
    b.cooldown -= dt;
    b.y = H / 2 - 40 + Math.sin(b.t * 1.6) * 120;
    // every 4s he lunges left toward the hero, then drifts back: that's the moment to ram him
    const phase = b.t % 4;
    b.x =
      phase > 2.6
        ? BOSS_X - Math.sin(((phase - 2.6) / 1.4) * Math.PI) * (BOSS_X - PLAYER_X - 40)
        : BOSS_X;
    // after each hit he runs away off the right edge, then comes back
    if (b.flee > 0) {
      b.x = PLAYER_X + 60 + Math.sin((1 - b.flee / FLEE_TIME) * Math.PI) * (W + 200 - PLAYER_X);
      b.t = 0;
    }
    // red tape only in the very last fight (MASTERMIND)
    if (b.mastermind && b.cooldown <= 0 && b.enter === 0 && b.flee === 0) {
      [n.seed, r] = rng(n.seed);
      n.tapes.push({ x: BOSS_X - 40, y: b.y, vy: (n.y - b.y) * 0.6 + (r - 0.5) * 80 });
      b.cooldown = 0.7 * L.tape;
    }
  } else {
    const licenceAt = LICENCE_AT[n.licenceIndex];
    if (!n.licence && licenceAt !== undefined && n.dist >= licenceAt && t < BOSS_AT[0]) {
      n.licence = { x: W + 60, y: H / 2, t: 0 };
      n.licenceIndex++;
    }
    if (n.dist >= n.nextSpawn) {
      [n.seed, r] = rng(n.seed);
      const gap = 175 + L.gap - t * 35,
        gapY = 90 + r * (GROUND - 180 - gap);
      [n.seed, r] = rng(n.seed);
      n.columns.push({
        x: W + 20,
        gapY,
        gap,
        headline: HEADLINES[Math.floor(r * HEADLINES.length)] ?? "SCANDAL",
      });
      n.voteList.push({ x: W + 20 + COL_W / 2, y: gapY + gap / 2, taken: false });
      [n.seed, r] = rng(n.seed);
      if (r < 0.55) n.riots.push({ x: W + 20 + COL_W + 110, h: 40 + r * 40 });
      n.voteList.push({ x: W + 20 + COL_W + 150, y: gapY + gap / 2 - 30, taken: false });
      [n.seed, r] = rng(n.seed);
      if (r < 0.4)
        n.voteList.push({
          x: W + 20 + COL_W + 230,
          y: gapY + gap / 2 + 20,
          taken: false,
          poppy: true,
        });
      // Festive runs draw one extra random number per column; normal runs keep their original sequence.
      if (n.festive) {
        [n.seed, r] = rng(n.seed);
        if (r < PRESENT_CHANCE)
          n.voteList.push({
            x: W + 20 + COL_W + 190,
            y: Math.max(
              60,
              Math.min(GROUND - 60, gapY + gap / 2 + (r < PRESENT_CHANCE / 2 ? -70 : 70)),
            ),
            taken: false,
            gift: true,
          });
      }
      n.nextSpawn = n.dist + MIN_SPAWN_GAP + 60 - t * 60;
    }
    if (!n.bonus && n.dist >= n.nextBonus) {
      [n.seed, r] = rng(n.seed);
      const total = BONUS_IDS.reduce((a, id) => a + BONUSES[id].weight, 0);
      let pick = r * total,
        who: BonusId = "cameron";
      for (const id of BONUS_IDS) {
        if (pick < BONUSES[id].weight) {
          who = id;
          break;
        }
        pick -= BONUSES[id].weight;
      }
      n.bonus = { who, x: W + 70, y: bonusY(who, 0), t: 0, hit: 0 };
      [n.seed, r] = rng(n.seed);
      n.nextBonus = n.dist + 2600 + r * 1400;
    }
    if (n.dist >= n.nextRival) {
      [n.seed, r] = rng(n.seed);
      const y = 60 + r * (GROUND - 140);
      [n.seed, r] = rng(n.seed);
      n.flyers.push({
        x: W + 60,
        y,
        who: RIVALS[Math.floor(r * RIVALS.length)] ?? "badenoch",
        vy: (r - 0.5) * 60,
        smashed: 0,
      });
      n.nextRival = n.dist + (1100 - t * 400) * L.rival;
    }
  }
  n.columns = n.columns.map((c) => ({ ...c, x: c.x - dx })).filter((c) => c.x > -COL_W - 10);
  n.riots = n.riots.map((c) => ({ ...c, x: c.x - dx })).filter((c) => c.x > -80);
  n.voteList = n.voteList.map((c) => ({ ...c, x: c.x - dx })).filter((c) => c.x > -20);
  n.flyers = n.flyers
    .map((f) =>
      f.smashed
        ? { ...f, x: f.x + 500 * dt, y: f.y - 700 * dt, smashed: f.smashed + dt }
        : { ...f, x: f.x - dx - 140 * dt, y: f.y + f.vy * dt },
    )
    .filter((f) => f.x > -80 && f.smashed < 1.2);
  n.tapes = n.tapes
    .map((p) => ({ ...p, x: p.x - 380 * dt, y: p.y + p.vy * dt }))
    .filter((p) => p.x > -30);
  if (n.licence) {
    if (n.boss) n.licence = null;
    else {
      const c = n.licence;
      c.t += dt;
      c.x -= dx + LICENCE_SPEED * dt;
      c.y = H / 2 + Math.sin(c.t * 1.5) * 45;
      if (c.x < -90) n.licence = null;
    }
  }
  if (n.bonus) {
    const b = n.bonus;
    b.t += dt;
    if (b.hit) {
      b.hit += dt;
      b.x += 420 * dt;
      b.y -= 520 * dt;
      if (b.hit > 1) n.bonus = null;
    } else {
      b.x -= dx + BONUSES[b.who].speed * L.speed * dt;
      b.y = bonusY(b.who, b.t);
      if (b.x < -90) n.bonus = null;
    }
  }
  // collisions
  if (n.y - PLAYER_R < 0) {
    n.y = PLAYER_R;
    n.vy = 0;
  }
  if (n.y + PLAYER_R >= GROUND) {
    if (n.protection > 0) {
      n.y = GROUND - PLAYER_R - 1;
      n.vy = FLAP * 0.6;
    } else {
      damage("Fell into the gutter press");
      return n;
    }
  }
  if (n.punch > 0) {
    const i = n.columns.findIndex((c) =>
      hitsBox(PLAYER_X + PUNCH_REACH, n.y, reach, c.x, 0, COL_W, GROUND),
    );
    if (i >= 0) {
      n.columns.splice(i, 1);
      n.power++;
      n.punch = 0;
    }
  }
  for (const c of n.columns) {
    if (
      n.protection === 0 &&
      (hitsBox(PLAYER_X, n.y, PLAYER_R, c.x, 0, COL_W, c.gapY) ||
        hitsBox(PLAYER_X, n.y, PLAYER_R, c.x, c.gapY + c.gap, COL_W, GROUND - c.gapY - c.gap))
    ) {
      damage(`Caught in a scandal: "${c.headline}"`);
      return n;
    }
  }
  for (const rt of n.riots)
    if (n.protection === 0 && hitsBox(PLAYER_X, n.y, PLAYER_R, rt.x, GROUND - rt.h, 60, rt.h)) {
      damage("Tripped over a riot barricade");
      return n;
    }
  for (const p of n.tapes)
    if (n.protection === 0 && (p.x - PLAYER_X) ** 2 + (p.y - n.y) ** 2 < (PLAYER_R + 12) ** 2) {
      damage("Tied up in MASTERMIND's red tape");
      return n;
    }
  if (
    n.licence &&
    (n.licence.x - PLAYER_X) ** 2 + (n.licence.y - n.y) ** 2 < (LICENCE_R + reach) ** 2
  ) {
    n.licenceHits++;
    n.licence.finish = LICENCE_WINDOW;
    n.licence.x = PLAYER_X + 250;
    n.licence.y = H / 2;
    n.vy = 0;
    n.punch = 0;
    return n;
  }
  n.flyers = n.flyers.map((f) => {
    if (!f.smashed && (f.x - PLAYER_X) ** 2 + (f.y - n.y) ** 2 < (reach + 28) ** 2) {
      n.smashed++;
      if (n.punch > 0) n.power++;
      return { ...f, smashed: 0.001 };
    }
    return f;
  });
  if (
    n.bonus &&
    !n.bonus.hit &&
    bonusSolid(n.bonus) &&
    (n.bonus.x - PLAYER_X) ** 2 + (n.bonus.y - n.y) ** 2 < (BONUSES[n.bonus.who].r + reach) ** 2
  ) {
    n.bonusPoints += BONUSES[n.bonus.who].points;
    n.bonusHits++;
    n.bonus.hit = 0.001;
  }
  if (
    n.boss &&
    n.boss.enter === 0 &&
    n.boss.invuln === 0 &&
    n.boss.flee === 0 &&
    (n.boss.x - PLAYER_X) ** 2 + (n.boss.y - n.y) ** 2 < (BOSS_R + reach) ** 2
  ) {
    n.boss.hp--;
    n.boss.invuln = FLEE_TIME;
    n.boss.flee = FLEE_TIME;
    n.vy = FLAP * 0.8;
    n.tapes = [];
    // beaten: he is dazed and the FINISH THEM window opens instead of running straight off
    if (n.boss.hp <= 0) {
      n.boss = {
        ...n.boss,
        hp: 0,
        x: Math.max(PLAYER_X + 230, Math.min(BOSS_X - 60, n.boss.x)),
        y: H / 2,
        t: 0,
        flee: 0,
        invuln: 0,
        finish: FINISH_TIME,
        charge: 0,
        ultra: 0,
      };
      n.vy = 0;
    }
  }
  n.voteList = n.voteList.map((c) => {
    if (!c.taken && (c.x - PLAYER_X) ** 2 + (c.y - n.y) ** 2 < (PLAYER_R + 14) ** 2) {
      if (c.gift) n.presents++;
      else if (c.poppy) n.poppies++;
      else n.votes++;
      return { ...c, taken: true };
    }
    return c;
  });
  return n;
}
