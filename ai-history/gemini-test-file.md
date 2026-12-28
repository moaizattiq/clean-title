# Gemini in the Antigravity command line tool: the hidden test

The tool was run once, with one task. This is the full task and its full answer. The files it wrote are in `tests/blind/`.

## Task from Claude Code

# Task: write a messy test file with a hidden answer key

You are testing a tool you cannot see. The tool takes a CSV of property listings that came from several sources, joins rows that are the same house, fixes what can safely be fixed, and sends anything doubtful to a person. Your job is to write a realistic, tricky file for it and an answer key saying what a careful human data manager would conclude.

Write exactly two files in this folder:

1. `blind.csv`: 90 to 110 rows of made-up data describing about 60 houses, using exactly the headings in HEADINGS.txt. Use real US cities and states with ZIP codes that fit them, in at least 5 states that are not all in the usual examples (TX, GA, MO, TN, IN). Invent all addresses. No real people.
2. `answers.json`: the key, in this shape:

```json
{
  "houses": [
    {
      "rows": [1, 14],
      "address": "12 Example St", "city": "Dallas", "state": "TX",
      "expect": "ready",
      "values": { "list_price": 200000, "sqft": 1500, "zip": "75201", "beds": 3, "baths": 2 },
      "why": "Row 14 is the same house with a longer street ending"
    }
  ],
  "unusable_rows": [{ "row": 30, "why": "No address" }]
}
```

- `rows` counts data rows from 1 (the heading line is not counted). Every row must appear exactly once, in `houses` or in `unusable_rows`.
- `expect` is `"ready"` if a careful person would accept the joined record without a decision, or `"person"` if someone must decide or supply something important. Missing beds, baths or ZIP is not important enough to need a person. A missing or impossible price or size is.
- In `values`, use null when no trustworthy value exists or a person must choose.

Make it messy the way real feeds are messy: spelling, capitals, spacing, abbreviations, number and date formats, missing values, impossible values, sources that disagree, near-identical addresses that are different houses, units in one building, and anything else you have seen go wrong in practice. Include at least 10 kinds of mess and at least 8 houses that look alike but are different. Do not add comments inside the CSV.

Check your own key at the end: every row used once, and every value consistent with the rows. Then reply with a short list of the kinds of mess you used.

## Gemini

Created [blind.csv](file://~/scratch/gemini-blind/blind.csv) (100 data rows across 60 houses and 5 unusable rows, using the exact heading line from [HEADINGS.txt](file://~/scratch/gemini-blind/HEADINGS.txt)) and [answers.json](file://~/scratch/gemini-blind/answers.json) (44 `ready`, 16 `person`, 5 `unusable_rows`), covering 6 states (**OH, NC, AZ, PA, MI, FL** — none from TX, GA, MO, TN, or IN). Every row number `1–100` appears once and values were cross-checked directly against the CSV rows (no shell commands or scripts were run).

### Kinds of mess included
- **Street abbreviations, directionals & ordinals:** `St`/`St.`/`Street`, `Ave`/`Avenue`, `Rd`/`Road`, `Ln`/`Lane`, `Dr`/`Drive`, `Ct`/`Court`, `Pl`/`Place`, `Ter`/`Terrace`, `Pkwy`/`Parkway`, `N`/`North`, `E`/`East`, and `4th St` vs `Fourth Street`.
- **Casing, whitespace & punctuation:** `ALL CAPS`, all-lowercase rows, leading/trailing spaces, double internal spaces, and extra periods.
- **Spelling & OCR typos:** `Raliegh`, `Pittsburg`, `Pheoenix`, `Charlote`, `Tucsn`, `Jacksonvile`, `Grand Rapis`, `Colombus`, `Boulvard`, `Parkwy`, `Strret`, and letter-`O` in ZIP `432O6`.
- **State, ZIP & embedded-address variants:** full names (`Ohio`, `Arizona`, `Florida`, `Michigan`, `Pennsylvania`, `North Carolina`), abbreviated forms (`Ariz.`, `Mich.`, `Penn.`), ZIP+4 (`43202-1410`, `15206-2104`, `27601-1008`), Excel float ZIP (`28205.0`), padded ZIP spaces (`" 15210 "`), and full `address, city, state zip` stuffed into `address` with blank location columns.
- **Number & unit formatting:** `$285,000`, `$445,000.00`, `$310k`/`$388K`/`$475k`, `310000.00`, pandas-style floats (`1.0`, `820.0`, `2021.0`), `3 bd`/`2 ba`, fractional baths (`1 1/2`), `1,580 sq ft`/`2,450 sf`/`1,740 sqft`, and `0.25 acres` in `lot_sqft` (matching `10890`).
- **Date formats & impossible dates:** `YYYY-MM-DD`, `MM/DD/YYYY`, `MM/DD/YY`, `MM-DD-YY`, `YYYY/MM/DD`, `Oct 12, 2026`, `18 Oct 2026`, `5 Sep 2026`, plus impossible dates `2026-02-30` and `2099-04-01`.
- **Missing & sentinel values:** blanks in optional fields (`zip`, `beds`, `baths`), blanks in required fields (`sqft`, `list_price`), `N/A`, `TBD`, `0`, and `$1` placeholders.
- **Impossible values:** negative `list_price` (`-275000`), negative `sqft` (`-1650`), tiny `sqft` (`42`), huge `sqft` (`450000`), `$99,999,999` price placeholder, `beds: -2`, `year_built: 2045`, `days_listed: -5` / `9999`.
- **Column swaps & metadata bugs:** `city`/`zip` swapped (row 20), `sqft`/`lot_sqft` swapped across duplicate rows (rows 5 & 63), `list_price`/`sqft` swapped on an unconfirmed single row (row 83), missing `record_id`/`id`/`source` (row 80), and a buggy reused `id` (`MLS-88412`) on two completely unrelated houses (rows 2 & 41).
- **Source disagreements:** conflicting `list_price` (same date, missing-zero typo, and price+status conflict), conflicting `sqft` (no majority), and combined `beds` + `sqft` disagreement.
- **Property type, status & source drift:** `Single Family`/`SFR`/`SFH`/`Single-Family Home`/`single family res`, `Townhouse`/`TH`/`Townhome`, `Condo`/`Condominium`, `Duplex`/`Multi-Family`, `Active`/`ACTIVE`/`active`/`For Sale`/`PRICE REDUCED`/`Sold`, and varied source names (`Zillow`/`zillow.com`/`ZILLOW_FEED`, `MLS`/`mls`/`mls_matrix`, `Redfin`/`redfin-api`).
- **Look-alike distinct houses (19 houses across 9 clusters):** `418 Oakwood St` vs `Ave`, `215 N` vs `S Pinecrest Dr`, `740 E` vs `W Hawthorne Rd`, `1324` vs `1342 Sycamore Ln`, `510 Maple Ave` in Charlotte vs Raleigh (same state), `882 Briarwood` vs `Briarcliff Ct`, `620 Riverbend Rd` Units `1`/`2`/`3`, `305 Lantern Way` Apt `1A` vs `1B`, and `615 E 12th Ave` vs `St`.
- **Unusable rows (5):** missing address, PO Box, `TBD` placeholder, test junk row, and street name without house number.