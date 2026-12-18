import { describe, expect, it } from "vitest";
import {
  creditsFor,
  DEFAULT_VOICE_SETTINGS,
  dayLimitFor,
  estimateCredits,
  londonDay,
  parseVoiceSettings,
  wavSeconds,
  type VoiceSettings,
} from "./voice-budget";
import { clipKeyFor } from "./voice-clip-key";
import { VoiceRefused, voiceOnce, type Claim, type Finish, type StudioDeps } from "./voice-studio";

/** A WAV of the given length at the presenter's rate (24 kHz, 16-bit, mono = 48,000 bytes a second). */
function wav(seconds: number): Uint8Array {
  const b = new Uint8Array(44 + Math.round(seconds * 48_000)),
    v = new DataView(b.buffer);
  b.set([0x52, 0x49, 0x46, 0x46]);
  v.setUint32(28, 48_000, true);
  return b;
}
/** Stand-in ledger with the same rules as the database: one reservation per line, reservations count towards the limits. */
function studio(over: Partial<StudioDeps> = {}) {
  const rows = new Map<string, { status: string; est: number; credits: number | null }>();
  const log = { generated: [] as string[], saved: [] as string[], finished: [] as Finish[] };
  const spent = () => [...rows.values()].reduce((a, r) => a + (r.credits ?? r.est), 0);
  const deps: StudioDeps = {
    async claim(key, _line, est, day, month): Promise<Claim> {
      const r = rows.get(key);
      if (r && r.status !== "failed") return r.status as Claim;
      if (spent() + est > day) return "day_limit";
      if (spent() + est > month) return "month_limit";
      rows.set(key, { status: "making", est, credits: null });
      return "claimed";
    },
    async generate(line) {
      log.generated.push(line);
      await new Promise((r) => setTimeout(r, 5));
      return wav(8);
    },
    async save(key) {
      log.saved.push(key);
      return true;
    },
    async finish(key, f) {
      log.finished.push(f);
      const r = rows.get(key)!;
      r.status = f.status;
      r.credits = f.credits;
    },
    ...over,
  };
  return { deps, rows, log, spent };
}
const S: VoiceSettings = { ...DEFAULT_VOICE_SETTINGS, firstDay: "2026-12-01" };
const NOW = new Date("2026-12-13T12:00:00Z");
const LINE = "UK net debt. £2.8tn. Source: ONS.";

describe("one place voices a line", () => {
  it("simultaneous requests for the same line voice it once", async () => {
    const s = studio();
    // Keep generation pending until every concurrent request has checked the ledger.
    // A timer alone cannot guarantee this when asynchronous hashing is slow on CI.
    let release!: () => void;
    const allClaimed = new Promise<void>((resolve) => {
      release = resolve;
    });
    let claims = 0;
    const claim = s.deps.claim;
    s.deps.claim = async (...args) => {
      const result = await claim(...args);
      if (++claims === 12) release();
      return result;
    };
    const generate = s.deps.generate;
    s.deps.generate = async (line) => {
      await allClaimed;
      return generate(line);
    };
    const out = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        voiceOnce(s.deps, S, NOW, LINE, i % 2 ? "job" : "stream"),
      ),
    );
    expect(s.log.generated).toHaveLength(1);
    expect(out.filter((r) => r.outcome === "voiced")).toHaveLength(1);
    expect(out.filter((r) => r.outcome === "making")).toHaveLength(11);
    expect((await voiceOnce(s.deps, S, NOW, LINE, "job")).outcome).toBe("ready");
    expect(s.log.generated).toHaveLength(1);
  });
  it("the cost is reserved before voicing, so requests at the same moment cannot pass the limit together", async () => {
    const s = studio();
    const est = estimateCredits(LINE + " 0");
    const tight: VoiceSettings = { ...S, dailyLimit: est * 2.5 };
    const out = await Promise.all(
      Array.from({ length: 8 }, (_, i) => voiceOnce(s.deps, tight, NOW, `${LINE} ${i}`, "job")),
    );
    expect(out.filter((r) => r.outcome === "voiced")).toHaveLength(2);
    expect(out.filter((r) => r.outcome === "day_limit")).toHaveLength(6);
    expect(s.log.generated).toHaveLength(2);
    expect(s.spent()).toBeLessThanOrEqual(tight.dailyLimit);
  });
  it("the monthly limit stops new voicing too", async () => {
    const s = studio();
    expect((await voiceOnce(s.deps, { ...S, monthlyLimit: 0.001 }, NOW, LINE, "job")).outcome).toBe(
      "month_limit",
    );
    expect(s.log.generated).toHaveLength(0);
  });
  it("paused means nothing is reserved or voiced", async () => {
    const s = studio();
    expect((await voiceOnce(s.deps, { ...S, paused: true }, NOW, LINE, "stream")).outcome).toBe(
      "paused",
    );
    expect(s.rows.size).toBe(0);
    expect(s.log.generated).toHaveLength(0);
  });
  it("records the real cost from the clip's own length", async () => {
    const s = studio();
    await voiceOnce(s.deps, S, NOW, LINE, "job");
    expect(s.log.finished[0]).toMatchObject({
      status: "ready",
      seconds: 8,
      bytes: 44 + 8 * 48_000,
    });
    expect(s.log.finished[0]!.credits).toBeCloseTo(8 * 0.002, 3);
  });
  it("no answer from the voice service is never tried again by itself, and stays counted as spent", async () => {
    const s = studio({
      async generate() {
        throw new Error("socket closed");
      },
    });
    expect((await voiceOnce(s.deps, S, NOW, LINE, "job")).outcome).toBe("unknown");
    expect((await voiceOnce(s.deps, S, NOW, LINE, "job")).outcome).toBe("unknown");
    expect(s.log.finished).toHaveLength(1);
    expect(s.spent()).toBeGreaterThan(0);
  });
  it("a refusal costs nothing, and running out of credits stops the run", async () => {
    const s = studio({
      async generate() {
        throw new VoiceRefused("credits", "payment required");
      },
    });
    const r = await voiceOnce(s.deps, S, NOW, LINE, "job");
    expect(r).toMatchObject({ outcome: "failed", stop: "credits" });
    expect(s.spent()).toBe(0);
  });
  it("audio that came back but could not be saved is still counted as spent", async () => {
    const s = studio({
      async save() {
        return false;
      },
    });
    expect((await voiceOnce(s.deps, S, NOW, LINE, "job")).outcome).toBe("failed");
    expect(s.spent()).toBeCloseTo(8 * 0.002, 3);
  });
  it("a changed figure is a different clip, so old narration can never play against it", async () => {
    expect(await clipKeyFor("UK net debt. £2.8tn. Source: ONS.")).not.toBe(
      await clipKeyFor("UK net debt. £2.9tn. Source: ONS."),
    );
  });
});

describe("spending rules", () => {
  it("starts with the approved ceilings and voicing not paused", () => {
    expect(parseVoiceSettings(null)).toEqual({
      paused: false,
      firstDayLimit: 40,
      dailyLimit: 8,
      monthlyLimit: 150,
      firstDay: null,
    });
  });
  it("ignores impossible limits", () => {
    expect(
      parseVoiceSettings({
        dailyLimit: -5,
        monthlyLimit: "abc",
        firstDayLimit: 12.345,
        paused: "yes",
      }),
    ).toMatchObject({ dailyLimit: 8, monthlyLimit: 150, firstDayLimit: 12.35, paused: false });
    expect(parseVoiceSettings({ dailyLimit: 0 }).dailyLimit).toBe(0);
  });
  it("the first-day allowance applies only on the day the first fill runs", () => {
    const s = { ...DEFAULT_VOICE_SETTINGS, firstDay: "2026-12-14" };
    expect(dayLimitFor(s, "2026-12-14")).toBe(40);
    expect(dayLimitFor(s, "2026-12-15")).toBe(8);
    expect(dayLimitFor(DEFAULT_VOICE_SETTINGS, "2026-12-14")).toBe(8);
  });
  it("days are London days", () => {
    expect(londonDay(new Date("2026-06-30T23:30:00Z"))).toBe("2026-07-01");
  });
  it("prices a clip at the published rate, and reserves at least that for a normal read", () => {
    expect(creditsFor(10, 0)).toBe(0.02);
    expect(wavSeconds(wav(9.5))).toBeCloseTo(9.5, 3);
    expect(wavSeconds(new Uint8Array(10))).toBeNull();
    // The six clips saved on 13 Dec 2026 totalled 2,525,064 bytes and were billed 0.105 credits.
    expect(creditsFor((2_525_064 - 6 * 44) / 48_000, 0)).toBeCloseTo(0.105, 3);
    expect(estimateCredits(LINE)).toBeGreaterThan(creditsFor(6, LINE.length));
  });
});
