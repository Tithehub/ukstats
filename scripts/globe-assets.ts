import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Plugin } from "vite";

// Original Git blob identities and exact pixel-verified candidates from artifact 16708783936.
const textures = [
  {
    file: "earth-blue-marble.jpg",
    original: "e673a7c5e3da3f299d70c9daf608db4f6f9f2682",
    candidate: "b3b28d2717eac204e521bf964121e42990a7368e8638153dfc3b8d78ee0537c9",
  },
  {
    file: "earth-clouds-alpha.jpg",
    original: "850c0e9624bee6a6953817fbdbb89ccf96a3db34",
    candidate: "0a09f5be60f3679082f9c08822eb50fedbc4468ae70250ce46832948f9291f4b",
  },
  {
    file: "earth-night-lights.jpg",
    original: "2e2b9e6d38bd7a22b5e832d6a31eb7631827b3e8",
    candidate: "4351eb8c7af3a1c3cdbd84185e6b3ab4eb6987765c9e7ee93b1e7b57d2cabce5",
  },
] as const;

export function globeAssets(): Plugin {
  return {
    name: "ukstats-verified-globe-assets",
    apply: "build",
    enforce: "pre",
    config(config) {
      const root = resolve(config.root ?? ".");
      const cache = join(root, "node_modules", ".cache", "ukstats-globe");
      const alias: { find: string; replacement: string }[] = [];
      for (const texture of textures) {
        const original = readFileSync(join(root, "src", "assets", texture.file));
        const originalHash = createHash("sha1")
          .update(`blob ${original.length}\0`)
          .update(original)
          .digest("hex");
        if (originalHash !== texture.original) {
          console.info(`[globe-assets] using changed original ${texture.file}`);
          continue;
        }
        const result = spawnSync("jpegtran", ["-copy", "all", "-optimize"], {
          input: original,
          maxBuffer: 8 * 1024 * 1024,
          timeout: 30_000,
          windowsHide: true,
        });
        if (result.error || result.status !== 0 || !result.stdout) {
          console.info(`[globe-assets] using original ${texture.file}: JPEG tool unavailable`);
          continue;
        }
        const candidate = result.stdout;
        if (
          candidate.length >= original.length ||
          createHash("sha256").update(candidate).digest("hex") !== texture.candidate
        ) {
          console.info(`[globe-assets] using original ${texture.file}: candidate differs`);
          continue;
        }
        mkdirSync(cache, { recursive: true });
        const destination = join(cache, texture.file);
        writeFileSync(destination, candidate);
        alias.push({ find: `@/assets/${texture.file}`, replacement: destination });
        console.info(`[globe-assets] verified ${texture.file}: ${candidate.length} bytes`);
      }
      return { resolve: { alias } };
    },
  };
}
