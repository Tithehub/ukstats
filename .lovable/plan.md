# New main story: BBC licence fee petition (and small boats check)

## Small boats: what I found
Nothing is broken, so no change is planned here.

- The small boats figures are loading. The stored copy was refreshed today at 17:47 and holds 3,254 days of data.
- The Home Office's own "last 7 days" page, updated today at 09:19, lists **0 people and 0 boats for every day from 22 to 28 November 2026**. The Home Office file also shows 0 for each day back to 17 November.
- So the cards showing "0", "0 people" and "0 boats" are the published figures, not a loading fault.
- "Detected arrivals via illegal entry routes" shows as unavailable — that was already the case and is separate from the daily boats feed.

## Main story on the home page
Replace the current Financial Times story with Rupert Lowe MP's post about the petition.

What the main story box will show:

- **Label:** "Main story" and "Post on X and a Parliament petition — not an official statistic".
- **Headline (the petition's own title, as quoted in the post):** "Do not extend the BBC licence fee to streaming services"
- **Text (the post, word for word):** "The BBC licence fee is being extended to streaming services - we ALL find it unacceptable. So let's show the Government - sign and share this petition. Make a point. Don't just moan, sign/share."
- **Credit:** Rupert Lowe MP on X, 29 November 2026.
- **Main button:** "Sign the petition" → petition.parliament.uk/petitions/769762
- **Second button:** "View the post on X" → the link you sent
- The "About Restore Britain" button stays.
- The Financial Times chart and "Read on FT.com" button are removed.

### About the £180 figure
Neither the post nor the petition mentions £180 a year. The petition says only that there are "widespread reports that the Government is considering" the change. To keep to the no-made-up-figures rule, the story will not state £180 unless you send a source for it (for example a BBC or Government page), in which case I'll add it with that source and date.

### Live stream
The UK hour of the stream currently reads the main story's headline, credited and labelled "not official". It will read the new one the same way: "From Rupert Lowe MP on X … not official". Rented streams still never show it.

## Technical details
- `src/lib/featured-story.data.ts`: replace `FEATURED_STORY` (headline, standfirst, publisher "Rupert Lowe MP on X", url = the X post, published `2026-11-29T07:11:47.000Z`, `streamUk: true`); add optional fields `kind` label text, `actionUrl`, `actionLabel`, `sourceLabel` so the component is no longer FT-specific.
- `src/components/home/FeaturedStory.tsx`: drop the FT chart import and figure; render label, buttons and credit from the data fields.
- `src/lib/featured-story.test.ts`: expect "From Rupert Lowe MP on X" and "not official".
- Leave `stream-rundown.ts` logic unchanged (it reads publisher and headline from the data).
- Remove the now-unused `src/assets/ft-x-views-chart.png.asset.json` reference.

## Optional ideas
- Show the petition's live signature count (293,744 when checked today) read from Parliament's own petition feed, with its source and time.
- When the Home Office publishes zero for every day of the week, add a small line on the boats cards: "Home Office published 0 for each day" so a zero doesn't look like a fault.
