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
