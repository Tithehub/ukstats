/** Pure checks for the contact form. */
export const CONTACT_TOPICS = [
  "General question",
  "A figure looks wrong",
  "Privacy or my data",
  "Sponsorship or advertising",
  "Licensing, API or Rent UKStats",
  "Press",
] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
export interface ContactMessage {
  name: string | null;
  email: string;
  topic: ContactTopic;
  message: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MESSAGE_MIN = 10,
  MESSAGE_MAX = 4000;
/** At most this many messages from one address in an hour. */
export const HOURLY_LIMIT = 3;

/** The cleaned message, or the reason it cannot be sent. A filled hidden "website" box marks an automated sender. */
export function parseContactMessage(
  input: unknown,
): { ok: true; value: ContactMessage } | { ok: false; error: string } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const text = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string).trim() : "");
  if (text("website")) return { ok: false, error: "That message could not be sent." };
  const email = text("email").toLowerCase(),
    message = text("message"),
    name = text("name").slice(0, 80);
  if (email.length < 5 || email.length > 254 || !EMAIL.test(email))
    return { ok: false, error: "Please enter a valid email address so we can reply." };
  const topic = CONTACT_TOPICS.find((t) => t === text("topic"));
  if (!topic) return { ok: false, error: "Please choose what your message is about." };
  if (message.length < MESSAGE_MIN)
    return { ok: false, error: "Please write a little more so we can help." };
  if (message.length > MESSAGE_MAX)
    return {
      ok: false,
      error: `Please keep your message under ${MESSAGE_MAX.toLocaleString("en-GB")} characters.`,
    };
  return { ok: true, value: { name: name || null, email, topic, message } };
}
