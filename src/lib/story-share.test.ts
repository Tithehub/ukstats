import { describe, expect, it } from "vitest";
import {
  BOOK_SHARE,
  INQUIRY_SHARE,
  JOIN_RESTORE_SHARE,
  MERCHANDISE_SHARE,
  storyShareOnX,
  storyShareText,
} from "./story-share";

const petition = {
  headline: "Do not extend the BBC licence fee",
  publisher: "Rupert Lowe MP on X",
  url: "https://x.com/a/status/1",
  actionUrl: "https://petition.parliament.uk/petitions/769762",
  actionLabel: "Sign the petition",
};
const plain = { headline: "A headline", publisher: "A Paper", url: "https://example.org/story" };

describe("main story sharing", () => {
  it("shares the direct external merchandise shop", () => {
    expect(new URL(storyShareOnX(MERCHANDISE_SHARE)).searchParams.get("text")).toContain(
      "https://restorebritainmerchandise.org/",
    );
    expect(storyShareText(MERCHANDISE_SHARE).length).toBeLessThanOrEqual(280);
  });
  it("shares Restore Britain's own membership page", () => {
    expect(new URL(storyShareOnX(JOIN_RESTORE_SHARE)).searchParams.get("text")).toContain(
      "https://www.restorebritain.org.uk/join_us",
    );
    expect(storyShareText(JOIN_RESTORE_SHARE).length).toBeLessThanOrEqual(280);
  });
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
  it("shares the inquiry and the book with their own credit and link, within X's limit", () => {
    const inquiry = storyShareText(INQUIRY_SHARE);
    expect(inquiry).toContain("“The Rape Gang Inquiry” — Rupert Lowe MP and Restore Britain");
    expect(inquiry).toContain("https://www.therapeganginquiry.org/");
    const book = storyShareText(BOOK_SHARE);
    expect(book).toContain("“The Grooming Gang Cover-Up” — Tommy Robinson and Peter McLoughlin");
    expect(book).toContain("https://www.amazon.co.uk/dp/0995584982");
    for (const t of [inquiry, book]) expect(t.length).toBeLessThanOrEqual(280);
  });
});
