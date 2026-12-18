import { describe, expect, it } from "vitest";
import { MESSAGE_MAX, parseContactMessage } from "./contact";

const good = {
  name: " Sam ",
  email: " Sam@Example.com ",
  topic: "A figure looks wrong",
  message: "The inflation card shows last month's date.",
};

describe("contact form checks", () => {
  it("accepts a complete message and tidies it", () => {
    expect(parseContactMessage(good)).toEqual({
      ok: true,
      value: {
        name: "Sam",
        email: "sam@example.com",
        topic: "A figure looks wrong",
        message: good.message,
      },
    });
  });
  it("a name is optional", () => {
    const r = parseContactMessage({ ...good, name: "" });
    expect(r.ok && r.value.name).toBe(null);
  });
  it("needs a real email address, a listed topic and a message of sensible length", () => {
    expect(parseContactMessage({ ...good, email: "sam@" }).ok).toBe(false);
    expect(parseContactMessage({ ...good, topic: "Other" }).ok).toBe(false);
    expect(parseContactMessage({ ...good, message: "hi" }).ok).toBe(false);
    expect(parseContactMessage({ ...good, message: "x".repeat(MESSAGE_MAX + 1) }).ok).toBe(false);
  });
  it("refuses automated senders that fill the hidden box", () => {
    expect(parseContactMessage({ ...good, website: "http://spam" }).ok).toBe(false);
  });
  it("refuses anything that is not a form", () => {
    expect(parseContactMessage(null).ok).toBe(false);
  });
});
