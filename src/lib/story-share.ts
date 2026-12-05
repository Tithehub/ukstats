import type { FeaturedStory } from "./featured-story.data";

/** The link a shared main story points to: its petition/action when it has one, else the story itself. */
export const storyShareLink = (s: Pick<FeaturedStory, "url" | "actionUrl">) => s.actionUrl ?? s.url;

/** Ready-to-post text for a main story: the publisher's own headline, its credit and the link — no figures. */
export function storyShareText(s: Pick<FeaturedStory, "headline" | "publisher" | "url" | "actionUrl" | "actionLabel">): string {
  const call = s.actionUrl && s.actionLabel ? `${s.actionLabel} 👇` : "Read it 👇";
  return `“${s.headline}” — ${s.publisher}\n\n${call}\n${storyShareLink(s)}\n\nvia @ukstatsglobal`;
}

/** Opens X's post box already filled with the story text. */
export const storyShareOnX = (s: Parameters<typeof storyShareText>[0]) =>
  `https://x.com/intent/post?text=${encodeURIComponent(storyShareText(s))}`;
