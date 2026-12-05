import { describe, expect, it } from "vitest";
import { storyShareOnX, storyShareText } from "./story-share";

const petition = { headline: "Do not extend the BBC licence fee", publisher: "Rupert Lowe MP on X", url: "https://x.com/a/status/1", actionUrl: "https://petition.parliament.uk/petitions/769762", actionLabel: "Sign the petition" };
const plain = { headline: "A headline", publisher: "A Paper", url: "https://example.org/story" };

describe("main story sharing", () => {
  it("shares the headline, its credit and the petition link", () => {
    const t = storyShareText(petition);
    expect(t).toContain("“Do not extend the BBC licence fee” — Rupert Lowe MP on X");
    expect(t).toContain("Sign the petition 👇\nhttps://petition.parliament.uk/petitions/769762");
    expect(t).toContain("@ukstatsglobal");
    expect(t.length).toBeLessThanOrEqual(280);
  });
  it("links the story itself when there is no petition", () => {
    expect(storyShareText(plain)).toContain("Read it 👇\nhttps://example.org/story");
  });
  it("opens X with the same text filled in", () => {
    const u = new URL(storyShareOnX(petition));
    expect(u.origin + u.pathname).toBe("https://x.com/intent/post");
    expect(u.searchParams.get("text")).toBe(storyShareText(petition));
  });
});
