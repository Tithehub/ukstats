import { createServerFn } from "@tanstack/react-start";

let cached: { id: string; ok: boolean; at: number } | null = null;

/** True when YouTube allows the video to play on other websites (oEmbed 200); 401/403 = embedding off. */
export const checkEmbeddable = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => {
    if (!/^[\w-]{11}$/.test(d?.id ?? "")) throw new Error("Bad video id");
    return d;
  })
  .handler(async ({ data }) => {
    const { configuredStream, checkConfiguredEmbed } = await import("./embed-check.server");
    const configured = await configuredStream();
    if (data.id !== configured) return { ok: false };
    if (cached && cached.id === configured && Date.now() - cached.at < 300_000)
      return { ok: cached.ok };
    const result = await checkConfiguredEmbed(data.id, configured);
    cached = { id: configured, ok: result.ok, at: Date.now() };
    return result;
  });
