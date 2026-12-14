import { describe, expect, it } from "vitest";
import { withBrowserSecurityHeaders } from "./browser-security-headers";

describe("browser document security headers", () => {
  it("adds the baseline without losing content, cookies or embed compatibility", async () => {
    const response = new Response("hello", {
      headers: { "content-type": "Text/HTML; charset=utf-8", "cache-control": "no-store" },
    });
    response.headers.append("set-cookie", "a=1; Path=/");
    response.headers.append("set-cookie", "b=2; Path=/");
    const out = withBrowserSecurityHeaders(response);
    expect(out.headers.get("x-content-type-options")).toBe("nosniff");
    expect(out.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(out.headers.getSetCookie()).toEqual(["a=1; Path=/", "b=2; Path=/"]);
    expect(out.headers.get("cache-control")).toBe("no-store");
    expect(out.headers.has("x-frame-options")).toBe(false);
    expect(await out.text()).toBe("hello");
  });

  it("protects the SSR error document without changing its status or body", async () => {
    const out = withBrowserSecurityHeaders(
      new Response("error", {
        status: 500,
        statusText: "Error",
        headers: { "content-type": "text/html" },
      }),
    );
    expect(out.status).toBe(500);
    expect(out.statusText).toBe("Error");
    expect(out.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await out.text()).toBe("error");
  });

  it("leaves JSON, redirects and media responses untouched", () => {
    for (const response of [
      Response.json({ ok: true }),
      Response.redirect("https://example.test/"),
      new Response("video", { headers: { "content-type": "video/mp4" } }),
    ]) {
      expect(withBrowserSecurityHeaders(response)).toBe(response);
    }
  });

  it("preserves existing explicit policies", () => {
    const out = withBrowserSecurityHeaders(
      new Response("", {
        headers: {
          "content-type": "text/html",
          "referrer-policy": "no-referrer",
          "content-security-policy": "default-src 'self'",
        },
      }),
    );
    expect(out.headers.get("referrer-policy")).toBe("no-referrer");
    expect(out.headers.get("content-security-policy")).toBe("default-src 'self'");
  });

  it("preserves a null body", () => {
    const out = withBrowserSecurityHeaders(
      new Response(null, { status: 204, headers: { "content-type": "text/html" } }),
    );
    expect(out.status).toBe(204);
    expect(out.body).toBeNull();
  });
});
