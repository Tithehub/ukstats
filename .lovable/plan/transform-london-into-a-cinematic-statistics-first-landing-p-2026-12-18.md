# Transform /london into a cinematic, statistics-first landing page

## Confirmed starting point

- `/london` is an interactive 360° photograph from Westminster Bridge, with drag, zoom, landmark markers, London time and weather. The photograph and its Domob / CC BY-SA 4.0 credit stay.
- At the owner's current 743 × 771 viewport, the national figures start hidden because the page only expands them when the screen is at least 900 pixels wide and 820 pixels tall.
- The headline, introduction, five displayed indicators and visible landmarks are currently hard-coded in the page. The existing London settings for those choices are loaded but not applied; only weather and motion-related behaviour are used.
- Navigation, place shortcuts, weather, markers and viewing controls compete across several edges of the screen. The figure cards carry the right provenance but read as a secondary strip rather than the page's main purpose.
- `/london` remains a private, noindex candidate. The existing broadcast homepage and published site are not part of this change.

## Design direction

Create a **cinematic national briefing**: the real London panorama supplies the sense of place, while official figures are immediately visible and unmistakably the main content.

Use the established UKStats navy, white, cool neutrals, Archivo and IBM Plex Mono. Replace the collection of floating pills and heavy glass panels with a quieter editorial layout: precise typography, fine dividers, compact labels and restrained navy surfaces only where text needs them. Preserve clear, untreated views of Parliament, Big Ben and the sky.

## Build in this order

### 1. Put the national briefing first

- Show the figures by default at every viewport, including 743 × 771 and phones. Remove the automatic collapsed state.
- Add a clearly labelled **National briefing** section with the owner-selected indicators from the existing London settings.
- On wide screens, use a composed five-figure dock with consistent value alignment and readable source details.
- On medium and phone screens, keep the same figures visible in a swipeable row: one complete card plus a visible part of the next, with an accessible previous/next control. Never require “Show figures” to discover them.
- Each figure shows its title, current published value, reference period, official source, publication date and next announced release. Show previous-period or year-ago context only where the register already supplies it. Held figures retain their existing warning wording.
- Link every figure to its existing explainer. Provide one clear **Explore all statistics** action for the full register.

### 2. Recompose the first screen

- Keep a compact UKStats header with Statistics, Release calendar, Live stream and Menu.
- Reduce the headline's dominance so the scene and figures have room. Use the saved headline and introduction rather than duplicating hard-coded copy.
- Keep **Explore the stats** as the primary action and **Watch the live stream** as the secondary action.
- Consolidate London time, weather and the “photograph is not live” note into one small, readable status block.
- Reserve the panorama's main focal area for Parliament and Big Ben; position text and data so they do not cover those landmarks at the target screen sizes.

### 3. Make exploration feel intentional

- Retain full 360° dragging, touch dragging, pinch/wheel zoom and keyboard looking.
- Replace scattered controls with one compact viewing toolbar: Places, Reset view, Zoom out, Zoom in, Pause/Play and Full screen.
- Make **Places** open a small labelled list for Parliament, Big Ben, River Thames and London Eye. Choosing one smoothly turns the panorama and opens its real figures.
- Keep minimal markers on the photograph. Emphasise the active place and suppress labels that would collide with the briefing or toolbar.
- Give the place-detail panel a clear heading, close button, Escape handling and focus return. Its figures continue to come only from the existing register.
- Add a **Reset view** action that returns to the original Parliament/Big Ben composition.
- Keep **Enjoy the view** as an immersive mode that hides the interface while leaving an obvious way back.

### 4. Apply the existing owner settings

- Apply the saved headline, introduction, selected indicator order, landmark visibility and idle-motion preference to this panorama page.
- Keep unsupported settings from the deleted procedural-city experiment out of the new interface rather than inventing replacements.
- Preserve administrator validation and existing server functions; no new settings system is needed.

### 5. Finish loading, accessibility and small-screen behaviour

- Keep the still photograph visible until the interactive panorama has drawn a real frame; retain it if WebGL is unavailable or fails.
- Load the sharper panorama only on devices that can use it. Avoid unnecessary large downloads on phones and data-saving connections.
- Use `PageFeedback` for recoverable statistics or weather failure states without blocking the photograph or navigation.
- Respect reduced motion from first render, keep all controls keyboard accessible, and maintain visible focus and at least 44-pixel touch targets.
- Ensure the data dock, place panel, menu and viewing toolbar do not overlap or trap content at the checked sizes.

## Explicit boundaries

- No Google tiles, Cesium, map-streaming service, generated buildings or another synthetic city.
- No new statistics, estimates, trends or sources. No changes to collection, refresh or publisher handling.
- No new paid service, external API, schema or payment work.
- No change to `/`, existing broadcasts, OBS routes or the published website.
- No publishing or homepage replacement without separate owner approval.

## Technical details

- Rework `src/components/london/LondonPhotoHome.tsx` into the briefing, compact status/header, place panel and viewing-toolbar composition; split focused child components only where that makes the page easier to maintain.
- Refine `src/components/london/Pano360.tsx` for reset/place navigation, marker collision behaviour, loading readiness and cleanup without replacing its working WebGL panorama renderer.
- Reuse `londonQuery`, `statsQuery`, `statLines`, `fmtDate`, `V2Menu`, `PageFeedback` and the existing fullscreen hook.
- Update the `.london-photo-*` and `.london-pano-*` rules in `src/styles.css`; remove obsolete layout rules rather than layering overrides on them.
- Keep `/london` noindex and retain the existing route loader and photograph credit.
- Add focused tests for any new pure view/marker or settings-selection rules; keep the existing panorama and statistics tests passing.

## Verification and hand-off

- Check at 743 × 771 with device scale 2, 390 × 844, 1280 × 1800 and 1920 × 1080.
- Verify figures are visible immediately without a click at every size.
- Exercise drag, zoom, reset, each place, its figures, Escape/close, immersive mode, pause, fullscreen where supported, keyboard navigation and reduced motion.
- Exercise phone-sized touch dragging and the figure-row controls; state separately if real-device pinch or smoothness remains unchecked.
- Check the still fallback with WebGL unavailable and the recoverable state when statistics cannot load.
- Check for runtime and console errors, run the relevant tests, and review the latest build result.
- Provide desktop, owner-viewport and phone screenshots for review. The current homepage stays unchanged and nothing is published.
