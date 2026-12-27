# Live news on the London homepage

## Goal
Enhance the existing London homepage, not redesign it. Add a restrained red headline ribbon and a compact 16:9 preview of the existing UKStats virtual newsroom. The preview expands to `/broadcast`, as confirmed by Marco, rather than using the YouTube stream.

## Confirmed starting point
- The UK homepage renders `LondonPhotoHome`: interactive panorama, navigation, London time/weather, place controls and sourced National briefing cards. It currently uses a fixed-height, overflow-hidden layout, so adding content requires deliberate short-screen handling.
- `/broadcast` renders the shared Orbit newsroom through `BroadcastHome` and `BroadcastView`. The latter currently sizes itself to the window and renders a fixed full-screen frame; it cannot simply be dropped into a small card.
- Headlines already come from `newsReportsQuery` and the stored `news-reports-v1` payload. This collection focuses on unrest, police notices and aviation events, not a comprehensive general-news service. This work will reuse that scope, not invent a broader feed.
- `OrbitTicker` supplies the existing broadcast styling, but its text items are not links and its label is yellow with red accents. Adapt that visual language into the requested red homepage ribbon without changing the on-air ticker.
- Existing voice retrieval checks saved clips first but can fall through to generation for authorised sessions. A homepage-only saved-audio policy is therefore necessary even for signed-in administrators.

## 1. Homepage composition
- Place a slim red ribbon immediately below the header, keeping the London scene and main headline unobstructed.
- Place the compact preview beside the introduction on wide screens; retain the weather readout in a smaller adjacent or supporting position.
- On phones and narrow tablets, place the preview beneath the introduction, above the existing briefing. Retain a useful view of London and all existing controls.
- Allow vertical scrolling where necessary instead of shrinking text, clipping controls or concealing statistics to fit a fixed screen height.
- Keep Archivo, IBM Plex Mono, navy, existing accents, imagery and photograph attribution. No new dashboard, marketing panels or commercial slots.
- “Enjoy view” hides the additions with the existing interface and pauses preview work/audio until restored.

## 2. Linked news ribbon
- Read the shared news query once, preserving publisher headlines, attribution, publication dates and original article links.
- Reuse the existing duplicate-removal and breaking-news age rules; retain News versus Police notice labels. Use “Latest updates” unless the existing two-hour breaking-news rule applies.
- Give linked items a homepage-friendly presentation with restrained transitions, readable text and a visible pause/resume control. Stop automatic movement for reduced-motion preferences; retain manual access to headlines.
- Validate article destinations as HTTP/HTTPS; do not construct unrelated internal news addresses.
- Keep the ribbon useful during loading or failure: explicitly indicate unavailable updates, and label retained data with its last check time rather than implying fresh headlines.
- Do not fetch extra travel-advice feeds solely for the ribbon. The newsroom may use its existing advice queries independently.

## 3. Compact existing newsroom preview
- Reuse the shared Orbit renderer, published figures and London-clock running order. Do not create another stream, iframe of the full site, separate timetable or generated presenter video.
- Add an opt-in container-sizing adapter to the shared renderer so the entire wide frame fits inside a reserved 16:9 area. Existing full-page and clean outputs keep their current default behaviour.
- Load the newsroom after the homepage’s main content is interactive, with a stable 16:9 placeholder and existing presenter imagery; do not make publisher collection a prerequisite for the homepage appearing.
- Share the homepage Query client so common statistics and headline requests are reused. Mount only one newsroom instance.
- Start the visual preview automatically, silently, after readiness. Keep the “AI presenter” attribution visible.
- Include compact mute/unmute, preview fullscreen and expand controls. The non-control preview area opens `/broadcast`; controls must not trigger navigation or panorama dragging.
- Expanding navigates to the existing visitor broadcast and stops preview audio before it leaves. Fullscreen enlarges the same preview instance rather than mounting another one; unsupported devices retain Expand.
- Provide an elegant unavailable state, Retry and a direct `/broadcast` link. Do not claim a technical failure means the broadcast itself is off air.

## 4. Sound, live state and cost safeguards
- Enforce a saved-clips-only policy throughout the preview’s presenter path, including secondary spoken lines. Missing clips remain silent; no `speakLine` or other AI-generation fallback is allowed from this preview.
- Disable read-ahead voice requests for the homepage preview. Only the current spoken line may retrieve saved audio, and only after the visitor enables sound.
- Start muted on every homepage arrival, regardless of a previously saved broadcast sound preference. Use one preview sound controller and the existing single-player mechanism.
- Stop playback and release timers/listeners on navigation, unmount, hidden page, Enjoy view and failure; resume visual playback when visible again without unexpectedly reopening sound.
- Show LIVE only while the renderer has reported readiness and is following the current shared timetable. This means the website’s live virtual newsroom, not confirmation of a YouTube transmission. Loading, paused, failed or frozen previews must not show LIVE.
- Preserve sponsors already in the broadcast, with existing honesty labels and priority. Do not add slots or change sponsorship prices, impression definitions, schedules or promotion selection.
- No new paid services, AI models, scheduled jobs, database tables or generated media.

## Technical scope
Expected changes: small homepage additions, two focused presentation pieces for the ribbon and preview, opt-in renderer sizing/readiness inputs, and a preview-only saved-audio policy threaded through the presenter helpers. Keep all new settings optional so `/broadcast`, `/globe/broadcast`, section feeds and rented outputs behave as before. Do not restructure the running-order or sponsor-break assembly.

Keep shared news-query keys and existing cache intervals. Avoid adding a blocking news loader to the homepage. Any freshness or LIVE decisions should use small pure helpers with tests rather than presentation-only assumptions.

## Verification
- Tests for saved-only audio with present and missing clips, signed-in sessions and private-key presence: generation is never invoked.
- Tests for LIVE eligibility, breaking-news age boundaries, duplicate removal and allowed headline links.
- Browser checks at 743×771, phone 390×844, tablet 768×1024 and desktop 1280×1800: panorama, markers, header/menu, source cards, ribbon links and preview remain usable without overlap or clipping.
- Check muted startup, unmute/mute, missing audio, blocked playback, fullscreen/unsupported fullscreen, expand/navigation, hidden-tab handling, Enjoy view and newsroom failure.
- Inspect requests to confirm shared headline/statistics queries are not duplicated and no AI-generation request occurs, including while signed in.
- Verify `/broadcast` Automatic/Wide/Upright controls and clean `/globe/broadcast` remain unchanged; run relevant broadcast, voice, ticker and layout tests and the latest build checks.
- Report any real-device playback or fullscreen checks not exercised. Publishing remains a separate action after review.

## Acceptance
The homepage opens with London still dominant, current linked headlines immediately visible and the existing virtual newsroom playing silently in a compact 16:9 preview. Visitors can turn sound on or enter `/broadcast` without sign-up, new AI generation, duplicate audio or changes to the existing broadcast addresses.
