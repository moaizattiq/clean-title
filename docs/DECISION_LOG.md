# Decision Log

Started: Sunday, December 27, 2026, about 2:00 PM Central. Due: Monday, December 28, about 2:00 PM Central.

Status words: **Decided** means Moaiz chose it. **Proposed** means the AI suggested it and Moaiz has not chosen yet.

## The user and the problem, in my own words

_Moaiz writes this after picking the product._

## Decisions

| # | Status | Decision | Options | Why |
| --- | --- | --- | --- | --- |
| 1 | Decided | Track 3, Messy Property Data | Track 1, Track 2, Track 3 | Closest to import work I have done. The seed file has traps that test judgment. |
| 2 | Decided | Build the "import gate": every house ends up ready or waiting on a person | Import gate, source report card, AI fix helper | Covers the whole floor in one flow and I can explain every rule. |
| 3 | Decided | Two rows are the same house when street address, city and state match after cleanup | id column, exact text, same specs, cleaned address | See the numbers below. |
| 4 | Changed after review | A missing price or size holds a house back. A missing ZIP, beds or baths goes through with a flag | Hold for any gap (52 houses), hold for price, size and ZIP (35), hold for price and size (15) | The brief says a missing ZIP is not the same as a $12 price. A blank is honest; a wrong price changes the deal. |
| 5 | Decided | When sources disagree on price, a person picks | County wins, newest wins, most common wins, person picks | At 4347 Ash Ave the county row has a different price and an impossible 45,000 sq ft, so no source is always right. |
| 6 | Decided | Save original rows and human decisions; work out the rest | Edit rows in place, save every version | Every change can be explained, and good data is never overwritten. |
| 7 | Decided | Vercel with Supabase, plus a daily job to keep it awake | Neon, Supabase without the job | Moaiz prefers Supabase, which also gives us login. Its free plan pauses projects with low activity over 7 days, so we added the job. The AI had recommended Neon. |
| 8 | Decided | Treat "135th St" and "135 St" as the same street, and add more street endings | Keep the six endings in the seed file | It raised correct matches from 73.5% to 93.8% on a fresh set of New York City homes. |
| 9 | Decided | Test on real public lists outside the app, and publish totals only | Load real homes into the app, skip real data | A real score without putting real homes in a public demo. |
| 10 | Changed after review | One-click demo plus one shared login; both ask for a name | Email sign-up, demo only, secret links | History needs a name. Skipping sign-up saves time, and reviewers can still switch devices. |
| 11 | Decided | Quality number = houses ready on arrival ÷ all houses, with "fully complete" beside it | Share of good cells, weighted score | One sentence explains it, and the second number keeps blanks visible. |
| 12 | Changed after review | A later file changes a price by itself only if no person decided it, its date is newer, and it is within 20% of the first accepted price | Newest upload wins, always ask | Old files cannot beat newer prices, and small drops cannot add up unseen. |
| 13 | Decided | A price a person turned down cannot come back by itself, and they are told | Newest wins, ask again | A file should not quietly undo a person. |
| 14 | Decided | AI only suggests column names, and a person confirms | AI decides, no AI | A wrong column match would damage every row. |
| 15 | Changed after review | Fix one-letter city typos but never change a real city; check that a ZIP fits its state; most common value for small conflicts | A 3-times-as-common rule, ask every time | The first version could have turned Justin, TX into Austin, TX. |
| 16 | Decided | Lot map plus before-and-after, with lots of motion | Dashboard, document style | Each house is visible, and progress is easy to see. |
| 17 | Decided | A price above ARV asks a person | Treat it as wrong, only warn, drop the check | ARV is an estimate, not a fact. |
| 18 | Decided | Show each source's change since its last file, and ship a week 2 sample | One-file table | The brief asks if a source is getting better or worse. |
| 19 | Decided | Get one thin version live first, then use agents. Motion comes last | Agents from the start, no agents | A finished simple flow beats separate parts that do not join. |
| 20 | Decided | Read "$475k" as 475,000 and "Mich." as Michigan | Only the states, neither | Each has one meaning, and each change is logged. |
| 21 | Decided | A row with shifted columns is rejected and listed, and the rest of the file loads | Stop the whole file | One bad row should not block 200 good ones. |
| 22 | Decided | A size or ZIP a person turned down cannot come back by itself either | Only prices | One rule for all three is easier to explain. |
| 23 | Decided | Split a full address typed in one box when city, state and ZIP are all blank | Reject the row | It saves real rows, and it only happens when nothing else could be meant. |
| 24 | Changed after review | Redesign the screens as a town seen from above, with road signs for scores and cities | Keep the plain version | Moaiz asked for a better look and gave the AI free choice. Each lot is a real house, its roof shows the house type, and an orange sign means a person is needed. |

## Facts we measured in the seed file

- 187 rows. After cleaning up addresses, 120 houses: 30 appear more than once, 90 appear once.
- Matching on `id` gives 91. 20 ids are used for more than one house; P081 is used for five.
- Matching on exact address text gives 153, because "Lane" and "Ln" look different.
- Matching on same city, type, year built, lot size, ARV and rent gives 30. That would erase 90 houses.
- 10 rows have a junk price ($12, $1,200 or $9,999,999). 5 have a good price on a duplicate row.
- 16 rows have missing or impossible square footage (blank, 120 or 45,000). 9 have a good value on a duplicate row.
- 27 rows have a missing or 4-digit ZIP. 7 have a good ZIP on a duplicate row.
- 3 houses have sources that disagree on a believable price.
- Dates with dashes that end in the year are day first: 25 have a first number over 12, none have a second number over 12. Dates with slashes that end in the year are month first: 19 have a second number over 12, none have a first number over 12.

## Test on real data

One-family home sales from the NYC sales list, checked against the city's separate tax-lot list (PLUTO). Both carry the official lot number, so we know the right answer. Sample: 1,860 sales covering 1,788 lots.

We found the gap on the first set of homes, so we ran the same rules again on a second set we had not looked at (1,760 sales, 1,689 lots found on both lists).

| Address rule | Right lot, first set | Right lot, fresh set |
| --- | --- | --- |
| Exact text | 69.7% | 70.2% |
| Six street endings from the seed file | 73.9% | 73.5% |
| Plus more endings and directions | 74.1% | 74.3% |
| Plus "135th" = "135" | 93.4% | 93.8% |

No address matched a wrong lot on the other list, in either set. In the fresh set, one address in the sales list belongs to two different lots, so our rule would wrongly join those two.

Many of the misses we looked at are missing endings ("123 Herzl"), missing Queens dashes ("8419" for "84-19"), or a different address on each list. We leave those alone instead of guessing. 810 of the 1,860 sales in the first set have a price of $0. The city says that means ownership changed without cash, such as parent to child, so $0 is not always a typo.

### Irving, Texas

Home permits from the City of Irving (15,481 rows, February 2022 on) checked against the city's official address list (114,724 addresses). Moaiz asked for this one because the job is in Irving.

- Our rule found 10,706 of 11,291 different permit addresses on the official list, or 94.8%. Exact text found 93.7%.
- Where both lists had a ZIP for a matched address, they agreed on 14,740 of 14,753 permits.
- "135th" = "135" made no difference here. It matters in New York City.
- The two lists share no ID, so this shows whether an address was found, not whether the match is proven right. The ZIP check is our second check.
- Some misses are apartments with a unit number ("Trl 52"). Units stay part of the address, so two apartments are never joined.
- Permit square feet is 0 or blank on 5,799 rows, so we do not use it as the size of the house.

## Assumptions

- The same street address, city and state means the same house. The seed file has no unit numbers. A new file with apartments would need a unit rule.

## What I cut

_Filled in as we go._

## What broke

_Filled in as we go._

## Hosting and cost

_Filled in after deploy._

## If I had one more week

_Filled in at the end._
