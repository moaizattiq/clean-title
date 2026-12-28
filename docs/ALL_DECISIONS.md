# All decisions

The full list behind the one-page [decision log](DECISION_LOG.md). **Decided** means Moaiz chose it from a set of options. **Changed after review** means Moaiz changed it after the plan reviews or a later look.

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
