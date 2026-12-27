# Make the London landing page look like a real photograph

## What I checked just now

I opened the London page at your screen size and looked at what you are seeing. The picture is a genuine photograph (Ilya Grigorik, June 2015, Wikimedia Commons), not generated. It does not read as one for three reasons, all my doing:

1. The photograph is too small. It is 2048 x 1152 pixels. Your screen needs about 1500 x 1550 real pixels for that area, so it is being stretched by about a third and then enlarged a little more for the movement effect. That makes it soft, like a painting.
2. A heavy navy wash sits on top of it. The left side is covered at 78% and the bottom at 85%, so most of the picture is tinted blue and the detail is buried.
3. The cards and the clock panel blur whatever is behind them, hiding more of it.

## What I will change

1. Replace the photograph with a much sharper real one: at least 5000 pixels wide, a real aerial or riverside view of London at dusk or night, free to use commercially, credited on the page. I will show you the candidate picture on its own, at full size, before fitting anything around it.
2. Remove the navy wash from the picture. Keep only a narrow soft shadow directly behind the headline and behind the row of figures, so the words stay readable and the rest of the photograph shows untouched.
3. Stop enlarging the picture. The slow movement stays only if it can be done without softening it; otherwise it goes.
4. Make the figure cards smaller and clearer so more of the photograph is visible, with the existing "Minimise figures" control kept.
5. Check it at your screen size, on a phone and on a wide desktop, and send you the screenshots.

## What this will and will not be

- It will be a sharp, real, still photograph of London filling the page, with the live clock, weather and sourced figures over it.
- It will not be a city you can fly around. That only exists with the streamed Google imagery on your reference site (the slower option 1). If that is what you actually expect, say so and I will not spend anything on this version.

## Unchanged

- The current home page and the published site stay as they are. Nothing is published.
- No new figures, no generated buildings, no video.

## Technical details

- Files: `src/assets/` (new picture pointer, old one removed), `src/components/london/LondonPhotoHome.tsx`, the `.london-photo-*` rules in `src/styles.css`.
- Serve two sizes of the picture (about 2560 and 5120 wide) with `srcset` so phones do not download the large one.
- Remove `scale(1.025)`; replace the two full-width gradients with local shadows behind the text blocks; drop `backdrop-blur-xl` on the cards.
- Browser check at 743 x 771 (dpr 2), 390 x 844 and 1920 x 1080.
