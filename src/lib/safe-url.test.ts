import { describe, expect, it } from "vitest";
import { isOwnReturnUrl } from "./safe-url";

describe("checkout and billing return links", () => {
  it("accepts only this site's own addresses", () => {
    expect(isOwnReturnUrl("https://ukstats.co.uk/reports?checkout=done")).toBe(true);
    expect(isOwnReturnUrl("https://stats.solutions/rent/dashboard")).toBe(true);
    expect(isOwnReturnUrl("https://stat-central-uk.lovable.app/advertise")).toBe(true);
  });
  it("rejects other sites, including other lovable.app projects", () => {
    expect(isOwnReturnUrl("https://someone-else.lovable.app/advertise")).toBe(false);
    expect(isOwnReturnUrl("https://evil.lovableproject.com/")).toBe(false);
    expect(isOwnReturnUrl("https://ukstats.co.uk.evil.example/")).toBe(false);
    expect(isOwnReturnUrl("http://ukstats.co.uk/")).toBe(false);
  });
});
