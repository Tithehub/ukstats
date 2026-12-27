# PER CAPITA — Population-Adjusted Comparison

## Finding from the official sources

A defensible rate per 100,000 cannot be calculated today, so the section will explain the gap rather than show a rate. Checked this turn:

- Ministry of Justice (18 Dec 2026 release and notes): the figures count conviction occasions, not people, and "should not be used to calculate population-based conviction rates for UK and foreign nationals". Nationality is the first one recorded by police, unverified, and uses non-standard categories.
- ONS: the annual "Population of the UK by country of birth and nationality" series was discontinued in October 2022; its last estimates are for the year ending June 2021. No annual population by individual nationality exists for 2022–2025.
- ONS Census 2021 (England and Wales): gives country of birth and passports held, by age and sex, for March 2021 only. "Passports held" is not the same thing as police-recorded nationality.
- ONS mid-year estimates 2021–2025: by age and sex, but with no nationality.
- An ONS reply dated 22 Dec 2026 concerns a nationality population method still in development; I have not yet read the reply itself.

So the numerator counts the wrong thing (occasions), and no population denominator exists for the same group, years and definition. No rate, multiplier or ranking will be shown, in line with the page's existing rule.

## What will be built

1. Replace the current short "Per-head rates: not published" block on the convictions page with a prominent section titled "PER CAPITA — Population-Adjusted Comparison", and rename its entry in the on-page contents.

2. Inside it:
   - A plain explainer of three different things: absolute counts, percentage shares (both already on the page) and population-adjusted rates, with a neutral worked illustration using made-up round letters (A ÷ B × 100,000), never real nationalities or figures.
   - A headline status: "Cannot be calculated from published data", stated as prominently as a figure would be.
   - A "What a valid rate needs / what is published" table with one row per ingredient: conviction numerator (people, not occasions), population denominator, reference year, geographical coverage, age and sex breakdown, matching definition. Each row shows what exists, its publisher and date, and exactly why it does not fit.
   - A definitions panel separating nationality, country of birth, citizenship (including dual and acquired British citizenship) and immigration status, saying which official source records which.
   - Why age and sex matter, and that neither the conviction tables nor a matching population are published by age and sex for each nationality.
   - The method UKStats would use if the data existed (people convicted ÷ resident population of the same nationality, sex and age band, same year, England and Wales, × 100,000, with suppressed cells left suppressed), so the test for adding a rate later is public.

3. A draft Freedom of Information request, shown on the page with a copy button, in three addressed parts:
   - Ministry of Justice: distinct individuals convicted of sexual offences, by recorded nationality, sex, age band and year, 2020–2025, England and Wales.
   - ONS: resident population of England and Wales by individual nationality, sex and age band for each year 2020–2025, or the latest held, with quality notes.
   - Home Office: whether conviction records can be matched to verified nationality and immigration status, and any such tables held.
   The wording accepts small-number suppression and asks for existing recorded information only. Links to the official request routes already listed on the Not Published page.

4. Not Published page: add a new entry for the missing population denominator (annual population by individual nationality, age and sex — ONS), update the existing per-head-rates entry to point to the new section and the draft request, and refresh the "last checked" date.

5. Keep everything else as it is: England and Wales only, Unknown never counted as foreign, no sponsors on the page, same navy design, same limits on share cards, broadcast lines and reports.

## Checks before finishing

- Read the ONS 22 Dec 2026 reply and the Census 2021 dataset pages in full, and open every new official link, before quoting them.
- Tests: no per-100,000 value, multiplier or rate ranking is produced anywhere; the draft request text and the new Not Published entry exist with an official source each.
- View the section on desktop and phone.
- Saved in the preview only; nothing published without your approval.

## Technical details

- Section content and the draft request live as dated, sourced data in src/lib (beside pnc-nationality.ts), rendered in src/routes/sexual-offence-convictions-by-nationality.tsx (current block at the `rates` heading).
- New gap entry in src/lib/not-published.ts next to `pnc-rates` and `pnc-individuals`; GAPS_CHECKED updated.
- No database, payment or feed changes. No population figures are placed beside conviction counts, so no rate can be read off the page.

## Optional ideas (not included)

- A separate, clearly labelled page of Census 2021 "passports held" counts as a population reference, kept apart from the conviction figures.
