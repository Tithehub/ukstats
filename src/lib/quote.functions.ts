import { createServerFn } from "@tanstack/react-start";
import { parseQuoteRequest } from "./quote";

/** Saves one quote request with the other business enquiries and tells the owner by email. Public: no account needed. */
export const sendQuoteRequest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const parsed = parseQuoteRequest(d);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.value;
  })
  .handler(async ({ data }) => {
    const { saveQuoteRequest } = await import("./quote.server");
    const r = await saveQuoteRequest(data);
    return r.ok ? { ok: true as const } : { ok: false as const, error: r.error };
  });
