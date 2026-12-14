import { describe, expect, it } from "vitest";
import { parseFigureSignup } from "./figure-alerts";

describe("figure update sign-ups", () => {
  it("records the email with the page and figure it was entered on", () => {
    expect(
      parseFigureSignup({ email: " Jane@Example.com ", page: "/explained/uk-house-prices" }),
    ).toEqual({
      email: "jane@example.com",
      page: "/explained/uk-house-prices",
      figureId: "uk-house-prices",
    });
    expect(parseFigureSignup({ email: "a@b.co", page: "/us/explained/us-cpi" })?.figureId).toBe(
      "us-cpi",
    );
  });
  it("refuses bad emails and pages that are not explainers", () => {
    expect(parseFigureSignup({ email: "not-an-email", page: "/explained/uk-cpi" })).toBeNull();
    expect(parseFigureSignup({ email: "a@b.co", page: "/history/uk-cpi" })).toBeNull();
    expect(
      parseFigureSignup({ email: "a@b.co", page: "https://evil.example/explained/x" }),
    ).toBeNull();
    expect(parseFigureSignup(null)).toBeNull();
  });
});
