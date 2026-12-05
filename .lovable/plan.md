# Keep the petition count on the home page up to date

## Why it is out of date

The count on the main story is not a live figure. When it was added on 1 December it was written into the page as a fixed, dated number: 807,915 signatures, "Checked 1 Dec 2026 · 12:21 GMT". Nothing reads Parliament's petition page again, so it never moved. It also sat outside today's refresh, because it is not one of the data feeds.

Parliament's own count for the same petition is 1,158,365 as of 11:27 today, and the petition is still open.

## What will change

1. The main story reads the signature count from Parliament's official petition feed for this petition, instead of a typed-in number.
2. The count refreshes about every 10 minutes and is saved, so the home page never waits on Parliament to load.
3. The line under the count shows the real time it was last read ("Checked 5 Dec 2026 · 11:27 GMT") instead of the fixed "12:21 GMT".
4. If Parliament does not answer, the last saved count stays, with its own date. No number is estimated or carried forward as if it were new.
5. If the petition closes, the count is shown as the final total with a "Closed" label.
6. The wording "Dated count — open the petition for the latest total" becomes "Official count from UK Parliament", with the same link to the petition.

The thumbnail, headline, post text, links and layout stay as they are. The count stays labelled as a petition, not an official statistic, and is not used in reports, embeds or rented streams.

## Technical details

- New pure parser `src/lib/petition.ts`: reads `data.attributes.signature_count`, `state` and `updated_at` from `https://petition.parliament.uk/petitions/769762.json`; returns null on any other shape. Small test beside it (valid payload, missing count, closed state).
- New `src/lib/petition.server.ts`: loader with 10-minute TTL, stored in `payload_cache` as `petition-<id>`, read-before-fetch and last-good on failure, following the existing loaders (e.g. news-reports.server.ts).
- New `src/lib/petition.functions.ts`: POST server function `getPetitionCount` plus shared query options.
- `featured-story.data.ts`: keep `petition.source` and the image source; the typed-in `signatures`/`checkedAt` remain only as the fallback shown before the first successful read.
- `FeaturedStory.tsx`: use the query for the count and checked time (rendered with the London-time formatter, time included), falling back to the snapshot; remove the hard-coded "12:21 GMT".
- Stream card for the main story is left figure-free, as now.
- Add one rule line to `src/lib/AGENTS.md`.

## Checking

- Parser test passes.
- Home page in the browser shows the same count as Parliament's page at that moment, with today's checked time.
