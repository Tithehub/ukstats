import { describe, expect, it, vi } from "vitest";
import { checkConfiguredEmbed } from "./embed-check.server";
import { ownLogoPath, signOwnedLogo } from "./rent-logo";
import { FRAME_SECONDS, parseArcadeProof, replayArcade, type ArcadeInput } from "./arcade-replay";
import { newGame, score, step } from "./lowes-mission";

describe("selected security fixes", () => {
  it("rejects an arbitrary video without contacting YouTube", async () => {
    const fetcher = vi.fn();
    expect(await checkConfiguredEmbed("abcdefghijk", "12345678901", fetcher)).toEqual({
      ok: false,
    });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("checks only the configured video and refuses redirects", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 200 }));
    expect(await checkConfiguredEmbed("abcdefghijk", "abcdefghijk", fetcher)).toEqual({ ok: true });
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ redirect: "error" });
  });
  it("rejects another owners logo and nested or traversing paths", () => {
    const owner = "11111111-1111-4111-8111-111111111111";
    expect(ownLogoPath(`storage:${owner}/logo.png`, owner)).toBe(`${owner}/logo.png`);
    expect(ownLogoPath("storage:22222222-2222-4222-8222-222222222222/logo.png", owner)).toBeNull();
    expect(ownLogoPath(`storage:${owner}/../logo.png`, owner)).toBeNull();
    expect(ownLogoPath(`storage:${owner}/a..png`, owner)).toBeNull();
  });
  it("never signs another owners private file", async () => {
    const owner = "11111111-1111-4111-8111-111111111111";
    const signer = vi.fn().mockResolvedValue("signed-own-logo");
    expect(
      await signOwnedLogo("storage:22222222-2222-4222-8222-222222222222/logo.png", owner, signer),
    ).toBeNull();
    expect(signer).not.toHaveBeenCalled();
    expect(await signOwnedLogo(`storage:${owner}/logo.png`, owner, signer)).toBe("signed-own-logo");
    expect(signer).toHaveBeenCalledWith(`${owner}/logo.png`);
  });
  it("derives a score from the server seed, including Christmas rules", () => {
    for (const festive of [false, true]) {
      let s = newGame(73, "journey", festive),
        frames = 0;
      const inputs: ArcadeInput[] = [[0, 1]];
      while (!s.over && frames < 10000) {
        s = step(s, FRAME_SECONDS, frames === 0);
        frames++;
      }
      expect(s.over).toBe(true);
      const proof = parseArcadeProof({ frames, inputs });
      expect(replayArcade(73, "journey", festive, proof, frames * FRAME_SECONDS * 1000)).toBe(
        score(s),
      );
      expect(replayArcade(73, "journey", festive, proof, 0)).toBeNull();
      expect(
        replayArcade(
          73,
          "journey",
          festive,
          { frames: frames + 1, inputs },
          frames * FRAME_SECONDS * 1000 + 1000,
        ),
      ).toBeNull();
    }
  });
  it("rejects invented input ordering, values and unfinished games", () => {
    expect(() =>
      parseArcadeProof({
        frames: 100,
        inputs: [
          [2, 1],
          [1, 1],
        ],
      }),
    ).toThrow();
    expect(() => parseArcadeProof({ frames: 100, inputs: [[1, 99]] })).toThrow();
    expect(() => parseArcadeProof({ frames: 100, inputs: [[100, 1]] })).toThrow();
    expect(replayArcade(1, "journey", false, { frames: 1, inputs: [] }, 1000)).toBeNull();
  });
});
