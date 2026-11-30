/** Pure checks for "Email me when this figure updates" sign-ups. */
export interface FigureSignup {
  email: string;
  page: string;
  figureId: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Only explainer pages take sign-ups: /explained/<figure> or /<country>/explained/<figure>. */
const PAGE = /^\/(?:[a-z]{2}\/)?explained\/([a-z0-9][a-z0-9-]{0,118})$/;

/** Returns the cleaned sign-up, or null when the email or page is not acceptable. */
export function parseFigureSignup(input: unknown): FigureSignup | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const email = typeof raw["email"] === "string" ? raw["email"].trim().toLowerCase() : "";
  const page = typeof raw["page"] === "string" ? raw["page"].trim() : "";
  if (email.length < 5 || email.length > 254 || !EMAIL.test(email)) return null;
  const figureId = PAGE.exec(page)?.[1];
  if (!figureId) return null;
  return { email, page, figureId };
}
