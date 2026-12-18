import { isWatchPath } from "@/lib/live/channels";
export const FOLLOW_X_DELAY_MS = 1500;
export const FOLLOW_X_STORAGE_KEY = "ukstats_followed_x";

export function canShowFollowX(pathname: string, search: string, followed: string | null) {
  if (followed === "true") return false;
  const segments = pathname.toLowerCase().split("/").filter(Boolean);
  // Full-screen broadcast pages are captured for television and streaming: nothing may sit on top of them.
  // The home page is the broadcast itself, so the same rule applies there.
  // The Living London page is a full-screen scene too.
  if (
    segments.includes("broadcast") ||
    isWatchPath(pathname) ||
    segments.length === 0 ||
    segments[0] === "london"
  )
    return false;
  if (
    segments.some((part) =>
      ["advertise", "auth", "signin", "sign-in", "login", "signup", "sign-up", "checkout"].includes(
        part,
      ),
    )
  )
    return false;
  // These pages contain the site's checkout forms, not just payment-return links.
  if (["/reports", "/rent/dashboard", "/sponsor-dashboard"].includes(pathname.replace(/\/$/, "")))
    return false;
  return !new URLSearchParams(search).has("checkout");
}
