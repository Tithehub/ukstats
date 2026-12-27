/** Shown wherever a player picks a public nickname. */
export const REAL_NAME_WARNING =
  "If you choose to appear on leaderboards, your nickname is shown publicly. We strongly recommend not using your real name.";

/** True when the nickname looks like it repeats part of the email (often a real name). */
export function looksLikeRealName(nickname: string, email: string | null | undefined): boolean {
  const n = nickname.toLowerCase().replace(/[^a-z]/g, "");
  if (n.length < 3 || !email) return false;
  const parts = (email.split("@")[0] ?? "")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((p) => p.length >= 3);
  const whole = parts.join("");
  return parts.some((p) => n.includes(p)) || (whole.length >= 3 && whole.includes(n));
}

export const AVATAR_MAX_BYTES = 1_000_000;
export const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** What a player agrees to when they switch leaderboards on. */
export const LEADERBOARD_CONSENT =
  "Show my nickname and scores on the public leaderboards. You can switch this off at any time.";

/** The stored choice: the date is kept only while the player has said yes. */
export function consentUpdate(
  show: boolean,
  now: Date,
): { show_on_leaderboards: boolean; leaderboard_consent_at: string | null } {
  return { show_on_leaderboards: show, leaderboard_consent_at: show ? now.toISOString() : null };
}
