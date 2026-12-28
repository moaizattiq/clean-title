# What we measured

The numbers behind the matching rule in the [decision log](DECISION_LOG.md). The real lists were checked outside the app. No real homes are in the app or this repo.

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
