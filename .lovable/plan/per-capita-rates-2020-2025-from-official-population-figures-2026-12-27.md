# Per capita rates, 2020–2025, from official population figures

## What the official sources allow (checked today)

A rate needs a population for the same group, year and place as the convictions (England and Wales). This is what exists:

| Year | Official population by nationality or birth | Can a rate be shown? |
| --- | --- | --- |
| 2020 | ONS Annual Population Survey, British / non-British nationality, by UK country | Yes |
| 2021 | Same survey (year to June 2021, the last edition), plus Census 2021 passports held, England and Wales | Yes |
| 2022 | ONS research estimate of the non-UK-born population, England and Wales, June 2022 — country of birth, not nationality | Yes, labelled "by country of birth" |
| 2023, 2024 | ONS non-UK-born estimates for the whole UK only | No — wrong area; shown as "No official population for England and Wales" |
| 2025 | Nothing yet; ONS plans country-of-birth estimates in spring 2027 | No |

So real figures can be calculated for 2020, 2021 and 2022. For 2023 to 2025 no official population exists to divide by, and carrying an older population forward would be an estimate, which UKStats does not do. Those years stay empty and name the missing figure.

I have confirmed these releases exist and what they cover, but have not yet opened the survey workbook to confirm it gives England and Wales figures with their margins of error. That is the first build step; if it does not, 2020 falls back to "not available" and I will tell you.

## What will be built

1. Inside the PER CAPITA section, replace the "Cannot be calculated" headline with a rate table: sexual offence conviction occasions per 100,000 residents, for two groups — recorded UK nationality, and all other recorded nationalities — one row per year 2020 to 2025.
2. Every rate shows its working beside it: the conviction count, the population figure, its publisher and date, the reference period, England and Wales, and the sum (count ÷ population × 100,000). Where ONS publishes a margin of error, the rate is shown as a range.
3. Individual nationalities for 2021 only, using Census 2021 passports held, and only where the conviction count is published (not suppressed) and the census has a matching country. Listed in the same order as the existing table, not ranked by rate.
4. Unknown nationality is left out of both groups and its count is shown next to the table, since it can change either rate.
5. Plain labels on every rate:
   - "UKStats calculation from two official figures — not an official statistic."
   - "Counts conviction occasions, not people: one person convicted twice is counted twice."
   - "The Ministry of Justice advises against calculating rates from these figures" with its reasons and link.
   - "Not adjusted for age or sex" — no matching breakdown is published.
   - For 2022: "Population is by country of birth; convictions are by police-recorded nationality. These are different groups."
6. No "times more likely" multiplier and no league table, on the page, share cards, broadcast lines or reports.
7. Keep the explainer, the definitions, the draft Freedom of Information request and the Not Published entry; reword them to say what is missing for 2023–2025, for age and sex, and for counts of people.
8. Update the saved project rule from "no per-head rates" to "rates only where an official population for the same year and area exists, always shown with their working and limits".

## Checks before finishing

- Every population figure copied by script from the ONS file, with the cell reference recorded; no hand-typed numbers.
- Tests: each rate equals count ÷ population × 100,000; no rate for 2023–2025, for Unknown or for any suppressed cell; no multiplier text anywhere.
- Desktop and phone check. Preview only — nothing published without your approval.

## Technical details

- New dated snapshot file in src/lib for the ONS population figures (source URL, table, period, margin of error), pure rate helper beside per-capita.ts, rendered in PerCapitaSection.tsx.
- Rates stay off the data feed, reports and broadcast unless you ask for them there.
- No database or payment changes.

## Risk to know

This goes against the Ministry of Justice's own guidance for this dataset, so the figures will be challenged. The labels above are what keep them defensible; I recommend not removing them.
