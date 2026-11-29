# Christmas thumbnail for Aim High, Vote Lowe — redrawn in the original style

## What you'll get
A new Christmas thumbnail drawn as one picture in the same cartoon style as the current one (bold outlines, bright colours, flying caped Rupert with the glowing fist, the big "AIM HIGH, VOTE LOWE" title), instead of the hat, sign and snow being pasted on top as they are now.

You will see the picture in chat first. Nothing on the site changes until you say yes.

## What's in the picture
- Rupert flying in the centre, wearing a Father Christmas hat that is part of the drawing
- The bonus characters: Ghost of Starmer (500), Tony the Devil (250), Little Pig Cameron (150)
- The newer characters: Andy Birdman in Grinch green, and the ginger TV Licence man in glasses and hi-vis with "BBC" on his clipboard
- Christmas extras: a "CHRISTMAS EDITION" sign, falling snow, Christmas trees, a snowman, wrapped presents, fairy lights, a snowy Westminster skyline
- The title kept fully readable (nothing covering "LOWE")

## Steps
1. Create the picture from the current thumbnail as the style reference, and send it to you in chat with a question: use it, or change something.
2. If you ask for changes, redo it and show it again.
3. Once you approve, use it everywhere the Christmas thumbnail appears: the games page, the home page games ribbon and the picture shown when the game link is shared.
4. Check it on the games page at desktop and phone sizes so the sign and title aren't cut off.

## Unchanged
- The normal (non-Christmas) thumbnail stays as it is, and comes back when you switch to "Normal game" on the Agents page.
- The game itself and the music are not touched.

## If the picture can't be made
The picture maker has refused some political scenes before (the BBC building). If it refuses this one, I'll tell you and offer the closest version it will make, rather than quietly keeping the pasted-on version.

## Technical details
- Generate with the image edit tool using `src/assets/games/aim-high-vote-lowe.jpg` as the reference, saved to `/tmp` for preview only.
- On approval, overwrite `src/assets/games/aim-high-vote-lowe-christmas.jpg` (1200×800) and rebuild `public/og/games-aim-high-vote-lowe-christmas.jpg` (1200×630, fitted on a blurred backdrop like the existing share picture). No code changes are needed: `useAimHighThumb` and the route's share-image tag already point at these files.
