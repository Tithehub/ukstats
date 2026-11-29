# Latest videos ribbon under the globe

## What you'll see

On the home page, directly under the globe and above the Free games ribbon, a new "Latest videos" ribbon:

- Each item shows the video's thumbnail, its headline exactly as the publisher wrote it, the channel name and how long ago it was posted.
- The ribbon scrolls sideways continuously, like the games ribbon, and pauses when you hover, touch or tab into it so an item can be picked.
- Tapping an item opens that video on YouTube in a new tab.
- A small "media, not official" label keeps it separate from the official figures and warnings.
- A "See all on the globe" link opens the full live feed.
- It follows the country picked on the globe; with no recent videos for that country it shows the latest from all countries, and it hides entirely if the feed has nothing.
- Visitors who have reduced motion switched on get a still ribbon they can swipe.

The existing "Latest videos" list in the country panel stays where it is.

## Steps

1. Build the ribbon as its own piece, using the same video feed the globe already loads, so it adds no extra network work.
2. Place it under the globe on the home page, above Free games, on both phone and desktop layouts.
3. Size thumbnails larger than the games icons (about 120 px wide) so headlines are readable on a phone.
4. Check it on a phone-sized and a desktop-sized screen: scrolling, pausing, links, and the empty state.

## Technical details

- New `src/components/home/VideoRibbon.tsx`: `useQuery(videoFeedQuery(false))` (shared cache key with GlobeExplorer), `filterFeed` for the selected country with fallback to all items, capped at about 20 items, duplicated track with the second copy `aria-hidden` and untabbable.
- Rendered in `HomeGlobe` in `src/components/home/UkLanding.tsx` before `<GamesRibbon />`, passed `search.c`.
- Reuse the `games-ribbon` / `games-ribbon-track` classes in `src/styles.css` (renamed or aliased to a generic ribbon class), with a slower duration for the wider items.
- Thumbnails from the feed's YouTube CDN URLs, lazy-loaded with fixed width/height to avoid layout shift; data read after hydration, so no hydration mismatch.
- No change to the feed, its sources or any figures.
