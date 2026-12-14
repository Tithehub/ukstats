import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { constants, deflateSync, inflateSync } from "node:zlib";
import type { Plugin } from "vite";

const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const approved = [
  {
    file: "orbit-presenter-closed-clean.png",
    original: "558569f77664b1fd9d683b1ed6721fd948d00e8832a9864f925e41bdc1b9c83e",
    candidate: "18062f1c194323f9c31241981f2241420b59e93d171db5c031503e875bedc11d",
    pixels: "01f7fe80f50d5de7c2e7c3b65925bf6bf90f883242bfd2f97a5f061fd0f9e197",
  },
  {
    file: "orbit-presenter-open-clean.png",
    original: "0b323c03e6905fef1dd61aae5b4d59c2ae64834d81ca73a4c5dcfc99b58d4860",
    candidate: "ef13e50f98bae938ad3554f25929ee5c723f049416e274970cdfe7cb48cd56ac",
    pixels: "b7fa4e49d9a575abedc960ccde1dfd566fdcc1cafcb2cacc2a1a495f37ae8f04",
  },
] as const;

const digest = (value: Buffer) => createHash("sha256").update(value).digest("hex");

function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function readChunks(data: Buffer) {
  if (!data.subarray(0, 8).equals(signature)) throw new Error("Invalid presenter PNG");
  const chunks: { tag: string; payload: Buffer; raw: Buffer }[] = [];
  for (let pos = 8; pos < data.length;) {
    const length = data.readUInt32BE(pos);
    const end = pos + length + 12;
    if (end > data.length) throw new Error("Truncated presenter PNG");
    const tag = data.toString("ascii", pos + 4, pos + 8);
    if (crc32(data.subarray(pos + 4, end - 4)) !== data.readUInt32BE(end - 4))
      throw new Error("Invalid presenter PNG checksum");
    chunks.push({ tag, payload: data.subarray(pos + 8, end - 4), raw: data.subarray(pos, end) });
    pos = end;
  }
  return chunks;
}

function imageData(chunks: ReturnType<typeof readChunks>) {
  return inflateSync(Buffer.concat(chunks.filter((c) => c.tag === "IDAT").map((c) => c.payload)));
}

function packIdat(payload: Buffer) {
  const chunk = Buffer.alloc(payload.length + 12);
  chunk.writeUInt32BE(payload.length);
  chunk.write("IDAT", 4, "ascii");
  payload.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), chunk.length - 4);
  return chunk;
}

/** Compress approved PNG data without changing pixels or metadata across zlib versions. */
function reproduce(original: Buffer, asset: (typeof approved)[number]) {
  if (digest(original) !== asset.original) return null;
  const chunks = readChunks(original);
  const pixels = imageData(chunks);
  if (digest(pixels) !== asset.pixels) throw new Error("Presenter pixel digest mismatch");
  let best = original;
  for (const strategy of [constants.Z_DEFAULT_STRATEGY, constants.Z_FILTERED, constants.Z_RLE]) {
    const packed = packIdat(deflateSync(pixels, { level: 9, memLevel: 9, strategy }));
    const parts: Buffer[] = [signature];
    let written = false;
    for (const chunk of chunks) {
      if (chunk.tag !== "IDAT") parts.push(chunk.raw);
      else if (!written) {
        parts.push(packed);
        written = true;
      }
    }
    const candidate = Buffer.concat(parts);
    if (candidate.length >= best.length) continue;
    const verified = readChunks(candidate);
    if (!imageData(verified).equals(pixels))
      throw new Error("Presenter compression changed pixel data");
    const metadata = (rows: ReturnType<typeof readChunks>) =>
      Buffer.concat(rows.filter((c) => c.tag !== "IDAT").map((c) => c.raw));
    if (!metadata(verified).equals(metadata(chunks)))
      throw new Error("Presenter compression changed metadata");
    best = candidate;
  }
  return best.length < original.length ? best : null;
}

export function presenterAssets(): Plugin {
  return {
    name: "ukstats-verified-presenter-assets",
    apply: "build",
    enforce: "pre",
    config(config) {
      const root = resolve(config.root ?? ".");
      const cache = join(root, "node_modules", ".cache", "ukstats-presenter");
      const alias: { find: string; replacement: string }[] = [];
      for (const asset of approved) {
        const original = join(root, "src", "assets", "stream", asset.file);
        const candidate = reproduce(readFileSync(original), asset);
        // Keep the approved originals if lossless compression cannot reduce their size.
        if (!candidate) {
          console.info(`[presenter-assets] using original ${asset.file}`);
          continue;
        }
        mkdirSync(cache, { recursive: true });
        const destination = join(cache, basename(asset.file));
        writeFileSync(destination, candidate);
        alias.push({ find: `@/assets/stream/${asset.file}`, replacement: destination });
        console.info(`[presenter-assets] verified ${asset.file}: ${candidate.length} bytes`);
      }
      return { resolve: { alias } };
    },
  };
}
