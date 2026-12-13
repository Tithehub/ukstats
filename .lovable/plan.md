# Make the nine section broadcasts match the existing broadcasts, with sponsor cards

## Goal

The nine section broadcasts (Economy, Population, Property, Weather, Transport, Employment, Healthcare, Environment, Government) should look and feel like the approved home broadcast and the Energy broadcast, and carry the same sponsor card.

## What you will see

```text
+--------------------------------------------------------------------+
| [UKSTATS | • LIVE]   ECONOMY · section title            clock/date |
|                                                                    |
| NEXT UP rail        (newsroom globe behind,      FEATURED FIGURE   |
| (figures in         held on Great Britain)       big value, source,|
|  this section)                                   period, published,|
|                                                  next release      |
| SPONSOR CARD                                     ---------------   |
| picture, name,                                   mini tiles: other |
| label, QR code                                   figures in section|
|                     [lower-third tag]                              |
| ticker: this section's published figures, with dates ------------- |
+--------------------------------------------------------------------+
```

- Same top badge (red UKSTATS + pulsing LIVE), same clock and date, same glass panels with the red accent line, same newsroom globe and orbit rings behind, same lower-third tag and scrolling ticker as the existing broadcasts.
- The sponsor card sits in the left column, in the same place and the same style as on the home broadcast: one at a time, picture, name and QR code, rotating every few seconds.
- The on-screen Pause / Next buttons and the "Know the source" text box are replaced by the broadcast layout; figures still rotate every 12 seconds. The QR code to the section page moves into the lower part of the left column.
- Every figure keeps its source, reference period, publication date and next release, exactly as now. Unavailable figures still say so; nothing is invented.

## Sponsor card rules

- Same sponsors and same order as the home broadcast, read from the same list, so no new sponsor slots or prices are created.
- The label above each card follows the honesty rules already saved: "Sponsored by" only for a business with a real payment record, "Founder's venture" for Marco Mead's businesses, "Connected company" or "Listed by UKStats" for the rest. Founder's ventures only fill slots no paying sponsor has taken.
- When there is no sponsor to show, the card reads "Sponsor this broadcast — ukstats.co.uk/advertise".
- The Government section: I will check it against the existing rule that keeps sponsors off political pages; if that rule applies, it shows the "Explore this section" card instead of a sponsor.

## What stays the same

- The home broadcast, the Energy broadcast, rented streams and all OBS addresses are not changed in appearance or behaviour.
- No presenter and no voice on the section broadcasts, so no voice costs.
- No new figures, feeds, schedules or paid services.
- Addresses stay /live/<section>/broadcast, and the menu and "Watch full-screen broadcast" buttons keep working.
- Nothing is published until you say so.

## Checks

- Open all nine in a browser at TV size (1920×1080), laptop and phone: no clipped text, sponsor card visible and rotating, ticker running.
- Confirm the sponsor labels match the sponsors page for each business.
- Confirm the home and Energy broadcasts look identical before and after.
- Run the existing automated checks plus new ones for the ticker text and sponsor label choice.

## Technical details

- Move `OrbitSponsor`, `SponsorPicture`, `sponsorSlide` and the `CornerSlide` type out of `src/components/stream/BroadcastView.tsx` into a shared `src/components/stream/OrbitSponsor.tsx`; BroadcastView imports them back unchanged (pure move, no behaviour change). `sponsorSlide` gains the tag from `sponsorLabel(row)` only for the section broadcasts, via an optional argument, so the home broadcast's wording is untouched in this change.
- Rebuild `src/components/live/SectionBroadcast.tsx` using the shared pieces: lazy `OrbitGlobe` behind `ClientOnly` (country "united kingdom"), `OrbitBackdrop`, `OrbitNextUp`, `OrbitLowerThird`, `OrbitTicker` (plain, label "<Section> live"), `OrbitSponsor`, with a hero card and mini tiles styled like EnergyBroadcast's `Hero`/`Mini`. Panels get `data-fit` so overflow is reported like the others.
- Sponsors: the existing `["stream-sponsors"]` query (`getSponsorBannerBoard`, POST) → `sponsorsForRegion(…, "/")` → `fillUnsold` → `sponsorSlide`; skipped when `noSponsorPage("/live/<id>")` is true.
- Add pure `sectionTicker(cards, now)` to `src/lib/live/section-broadcast.ts` (title · value · source · period; unavailable figures listed as unavailable) with tests; keep `sectionSlot` and `broadcastValue`.
- Rotation stays clock-driven (`sectionSlot`), so reloads land on the same card; reduced-motion visitors get a held card.
- Update `src/components/live/AGENTS.md`: section broadcasts share the Orbit pieces and the home broadcast's sponsor list; still no voice, figures or schedules of their own.
