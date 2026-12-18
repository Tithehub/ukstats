import type { FeaturedStory } from "./featured-story.data";
import { RESTORE_BRITAIN_JOIN_URL } from "./brand";

/** The link a shared main story points to: its petition/action when it has one, else the story itself. */
export const storyShareLink = (s: Pick<FeaturedStory, "url" | "actionUrl">) => s.actionUrl ?? s.url;

/** Ready-to-post text for a main story: the publisher's own headline, its credit and the link — no figures. */
export function storyShareText(
  s: Pick<FeaturedStory, "headline" | "publisher" | "url" | "actionUrl" | "actionLabel">,
): string {
  const call = s.actionUrl && s.actionLabel ? `${s.actionLabel} 👇` : "Read it 👇";
  return `“${s.headline}” — ${s.publisher}\n\n${call}\n${storyShareLink(s)}\n\nvia @ukstatsglobal`;
}

/** Opens X's post box already filled with the story text. */
export const storyShareOnX = (s: Parameters<typeof storyShareText>[0]) =>
  `https://x.com/intent/post?text=${encodeURIComponent(storyShareText(s))}`;

/** Share items for the independent works on the home page and inquiry page — title, credit and link only. */
export const INQUIRY_SHARE = {
  headline: "The Rape Gang Inquiry",
  publisher: "Rupert Lowe MP and Restore Britain",
  url: "https://www.therapeganginquiry.org/",
  actionUrl: "https://www.therapeganginquiry.org/",
  actionLabel: "Visit the inquiry",
};
export const BOOK_SHARE = {
  headline: "The Grooming Gang Cover-Up",
  publisher: "Tommy Robinson and Peter McLoughlin",
  url: "https://www.amazon.co.uk/dp/0995584982",
  actionUrl: "https://www.amazon.co.uk/dp/0995584982",
  actionLabel: "Get the book on Amazon UK",
};
export const MERCHANDISE_SHARE = {
  headline: "Restore Britain merchandise",
  publisher: "Restore Britain",
  url: "https://restorebritainmerchandise.org/",
  actionUrl: "https://restorebritainmerchandise.org/",
  actionLabel: "Visit the merchandise shop",
};
export const JOIN_RESTORE_SHARE = {
  headline: "Join Restore Britain",
  publisher: "Restore Britain",
  url: RESTORE_BRITAIN_JOIN_URL,
  actionUrl: RESTORE_BRITAIN_JOIN_URL,
  actionLabel: "Join on their website",
};
