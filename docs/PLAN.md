# Clean Title: build plan

Final version, after three outside reviews. Waiting for Moaiz's approval. New Western intern build challenge, Track 3 (Messy Property Data).
Started Sunday, December 27, 2026, about 2:00 PM Central. Due Monday, December 28, about 2:00 PM. Target: submit tonight.

## 1. What we are building

**For:** a data manager at a property company who imports listing files from five sources and has to answer for the numbers.

**Promise:** upload a messy file, and in one screen see what arrived, what was fixed, what needs a person, and how good the file was. Every value can explain itself.

**Main flow:** press "Try the demo" and enter a name → upload a file or use the sample → preview → accept → decide the waiting houses one at a time → export.

**What makes it different:** it does not merge houses that only look alike. In the sample file, matching on specs would turn 120 houses into 30.

## 2. Rules

All rules are plain code. No AI decides anything about the data. For the video, the rules fall into four groups.

### Fix it (logged, no questions)

| # | Rule | Example |
| --- | --- | --- |
| 1 | **Same house** = same cleaned address + city + state. Cleaning ignores capitals, extra spaces, periods and commas; shortens street endings and directions; treats "135th" and "135" alike, and "Apt 4", "#4" and "Unit 4" alike. Different units are different homes. The file's `id` column is never used. | "1238 Ash Drive" = "1238 ASH DR" |
| 2 | **Clean the format** when the meaning stays the same: capitals, spaces, "$144,000.0", "1,575 sqft", ZIP+4 cut to 5 digits, "Ft" to "Fort", "475k" to 475000, "Mich." to MI. A full address in one box is split when city, state and ZIP are all blank. | `$144,000.0` → `144000` |
| 3 | **City typo.** Real city names (US Census list, by state) are never changed. A name that is not real, and is one letter off from exactly one city in this file or the saved houses, is fixed. If two cities are possible, ask a person. If none is close, keep it with a note. | "Kansas Cty" → "Kansas City"; Austin and Justin both stay |
| 4 | **Dates.** Year-first is read as is. For other styles, look at every date in the file with that separator. A first number over 12 means day first; a second number over 12 means month first. If the file shows neither or both, leave unclear dates blank with a note. | `17-11-2026` shows dashes are day first |
| 5 | **Fill a gap** from another row of the same house when all its believable values are exactly equal. | 3240 Elm Ct: $9,999,999 replaced by $128,000 |
| 6 | **Small conflicts** (beds, baths, year, lot, estimates): most common value wins; a tie is blank with a note. Listing date, days listed and status come from the row with the newest listing date. | Made-up example: 3, 3 and 4 beds → 3 |

### Ask a person (the house waits)

| # | Rule | Example |
| --- | --- | --- |
| 7 | **Price or size is missing or not believable.** Price: $10,000 to $5,000,000. Size: 300 to 20,000 sq ft. | $12 |
| 8 | **Believable prices, sizes or ZIPs disagree** inside one file. | 4347 Ash Ave: $322,000 or $341,000 |
| 9 | **Price is above ARV** (the estimated value after repairs). ARV is only an estimate, so the price is kept and a person decides. | Made-up example: $400,000 with ARV $350,000 |
| 10 | **ZIP does not fit the state.** | A Georgia ZIP on a Texas house |

A house with two problems waits until both are decided.

### Let it through with a flag

| # | Rule | Example |
| --- | --- | --- |
| 11 | **Missing ZIP, beds or baths** export as blank with a note. A 4-digit ZIP counts as missing and is never padded with a zero. | `6414` could be 64147 or 64148 |

### Reject

| # | Rule |
| --- | --- |
| 12 | A row with no usable address, city or state is rejected and listed, because we cannot tell which house it is. So is a row with more values than headings, because its columns have shifted. |

### Later files

| # | Rule |
| --- | --- |
| 13 | A new price goes through by itself only if **no person has decided this house's price**, its listing date is newer, and it is within 20% (20% exactly is allowed) of the first accepted price. |
| 14 | Any other different price, size or ZIP asks a person. The old value stays trusted and exported, marked "change pending", until they decide. |
| 15 | If the price, size or ZIP is one a person already turned down, their pick stays, nothing is asked, and the house shows a notice: "A new file says $322,000 again. We kept Maria's $341,000." |
| 16 | A later file may fill a gap. A value we do not believe is ignored and logged when we already have a good one, as in rule 5. The same file twice is stopped with a link to the first import, unless that import was undone. |

**Quality numbers, using only that file's own rows and saved when it is accepted:**
- **Ready on arrival** = houses that needed no person ÷ all houses in the file. This is the big percentage.
- **Fully complete** = ready houses with price, size, ZIP, beds and baths all present ÷ all houses. Shown beside it, so blanks are never hidden.

### Numbers the sample file must give (these are tests)

| Check | Expected |
| --- | --- |
| Rows in, houses out | 187 rows, 120 houses |
| Houses with more than one row | 30, using 97 rows |
| Ready on arrival | 105 of 120 (87.5%) |
| Fully complete | 68 of 120 (57%) |
| Waiting | 15: 8 price (5 no believable value, 3 disagree) and 7 size |

| Field | Bad or missing rows | Rows filled from another row | Houses still without a value |
| --- | --- | --- | --- |
| Price | 10 | 5 | 5 |
| Size | 16 | 9 | 7 |
| ZIP | 27 | 7 | 20 |
| Beds | 20 | 8 | 12 |
| Baths | 21 | 9 | 12 |

Format fixes: 66 rows with city text changed, 12 prices written as text, 5 sizes with "sqft", 5 ZIP+4, 134 dates not in year-month-day style.

Rows with any bad or missing price, size, ZIP, beds or baths, by source: legacy 21 of 39, manual 19 of 42, county 17 of 38, agent 14 of 37, partner 10 of 31.

## 3. Screens

1. **Start.** One line on what the product does. "Try the demo" opens a private workspace, and the screen says it stays in this browser. A sign-in form takes the one shared login from the README, which works on any device. Both ask for a name once, for the history. No sign-up page.
2. **Home.** "Use the sample file" is the main button. Upload box, "Try the week 2 file" once the sample is in, past imports with their quality number, and exports.
3. **Column check** (only if needed). Headings we do not know, with a suggested match to confirm or change.
4. **Import result.** Big "ready on arrival" percentage with "fully complete" beside it. Lot map: one square per house, green for ready, orange with a dot for waiting. Before-and-after list of fixes, grouped by problem with counts. Errors by source, with the change since that source's last file. Buttons: accept, cancel, and later undo.
5. **Review.** One house at a time, prices first, then size, then anything else. Shows each value, its source and any other warning on that row. Approve a value shown, type another, reject the house, or skip. "3 of 15" progress. A value outside the normal range is allowed after a clear warning, because some real houses are.
6. **Houses.** Search and filter: ready, waiting, rejected. Each house opens its history: every original row, every rule that changed a value, and every person's decision with name and time. A decision can be changed here.
7. **Export.** Two CSV files: the clean list (ready houses only) and the change log (what, from, to, which rule or person, when).

**Look:** light, clean, one typeface (Public Sans, which has even-width numbers). Green and orange carry meaning and are never the only signal. Built with the Impeccable, Taste and UI/UX Pro Max guides.

**Motion:** rows gather into house squares after an import, the percentage counts up, a square turns green after a decision, old values get crossed out as new ones appear, the next card slides in, and the map celebrates when every house is decided. Nothing blocks a click, nothing runs over 1.5 seconds, and all of it is off for people who prefer less motion.

**Phone:** works at 375 px wide. Review buttons stay within thumb reach.

**Week 2 file:** a made-up second file we ship with the app. It has a small price change that goes through, a big jump that asks, the $322,000 for 4347 Ash Ave coming back, a filled ZIP, and one source that got better and one that got worse.

## 4. How it works inside

**Stack:** Next.js, TypeScript, Supabase (PostgreSQL and login), Drizzle, Tailwind, Papa Parse, Vitest, Playwright. Hosted on Vercel.

**Saved data.** Original rows are never changed. Decisions are only added. The clean list is rebuilt from both each time.

| Table | Holds |
| --- | --- |
| `imports` | user, file name, file fingerprint, column matches, status (preview, accepted, undone), times, saved quality numbers |
| `source_rows` | import, row number, the row exactly as it arrived |
| `decisions` | user, house key, field, action (approve, edit, reject), value, the rows shown at the time, name, time |
| `ai_calls` | user and time, for the daily limit |

**The core is one function with no database or network in it:**
`buildHouses(imports, decisions) → { houses, waiting, rejectedRows, changes, stats }`
It goes through accepted imports in order. Same input, same output. Undo marks an import as undone and runs it again. A decision only counts while the rows it was based on are still active. A rejected house stays rejected if a later file sends it again, until a person changes that.

**Privacy and safety**
- Every query is filtered by the signed-in user. Row-level security is on for every table with no public access, so the browser can never read tables directly.
- Limits: CSV only, 1 MB, 5,000 rows, with clear messages.
- Exported cells that start with `=`, `+`, `-` or `@` are made harmless, so a spreadsheet will not run them.
- Secrets live only in Vercel and a local file that Git ignores.
- The shared login is made by hand in Supabase. The app has no sign-up page.
- The city list comes from the US Census place file (32,363 places). Joined names are split, so "Nashville-Davidson" also counts as Nashville.

**Staying awake:** Supabase pauses free projects with low activity over 7 days. A Vercel daily job runs several real queries. Supabase also emails a warning about a week before pausing.

**AI column helper:** our nickname list goes first. Only unknown headings, with 3 sample values each, go to Gemini 3.1 Flash-Lite through OpenRouter. It must answer from our fixed list of field names or "not sure". A person confirms every match. If AI fails or takes over 8 seconds, the person picks from a menu. Limits: 5 calls per workspace per day, 200 per day in total, and a $5 cap on the key. Local testing uses a Gemini key.

## 5. Tests

- **Rules (Vitest):** every rule in section 2 has a test for the normal case and the edge, plus the sample file numbers.
- **History:** every value in the clean list can be traced to a row, a rule or a person.
- **Imports:** same file twice, undo, undo then upload again, exactly 20%, just over 20%, an older listing date, two small drops that add up, a new price after a person decided, a turned-down price coming back.
- **Privacy:** one workspace cannot read or change another account's data.
- **Full flow (Playwright):** demo → sample → accept → decide one house → refresh → still saved → export. Run on phone and desktop sizes, against the live site, and once more after a redeploy.
- **Awkward files:** renamed headings, no `source` column, commas inside quotes, a hidden mark at the start of the file, units, an empty file.
- **Blind test:** Gemini writes a messy file with a hidden answer key and never sees our rules. We save the file, the first score, what failed, the fix and the final score in the repo.
- **Real addresses (done, outside the app):** Irving, TX permits found 94.8% on the city's official list; New York City matched 93.8% to the right lot. We publish totals only, because the brief says not to use real personal data. No more time goes here.

## 6. Who builds what

**First, one thin version, built in order by me:** demo button → sample file → result → one decision → export, live on Vercel with plain screens. The shared types and database tables are fixed here.

**Then agents work in separate branches and folders:**

| Agent | Job | Folders |
| --- | --- | --- |
| Claude 1 | All rules and rule tests | `lib/rules` |
| Claude 2 | Later files, undo, shared login, AI helper, daily job | `db`, `lib/server`, `app/api` |
| Claude 3 | Real screens, lot map, phone layout, then motion | `app`, `components` |
| Gemini | Messy test file with a hidden answer key | outside the app |
| GPT | Reviews the rules code without seeing our reasoning | read only |

Each branch becomes a pull request that must pass tests. I merge rules first, then server, then screens. Every AI mistake goes in the AI log when it happens, with its commit.

## 7. Time

| Block | Limit | Done when |
| --- | --- | --- |
| 1. Accounts and thin version live | 60 min | Sample → one decision → refresh → export works on the public link |
| 2. Agents build in parallel | 45 min | Three pull requests pass their tests |
| 3. Join and fix | 45 min | The full flow works on the live site |
| 4. Moaiz tests it and learns every rule | 45 min | Moaiz can explain each group of rules without notes |
| 5. Phone, polish, motion | 45 min | Works at 375 px and with motion off |
| 6. Blind test and fixes | 30 min | Scores and mistakes are in the AI log |
| 7. README, logs, AI history | 30 min | A stranger can follow the README |
| 8. Video and submit | 45 min | Everything below is sent |

Total: 5 hours 45 minutes.

**Check at 2 hours of building:** if the full flow is not live, I stop and ask Moaiz what to do.

**To submit:** name, email, resume or LinkedIn, track, live link, shared login, repo link, video, both logs, AI history from Claude, Codex (GPT) and Gemini with a note on what was removed, start and end time, and hours worked.

**Video (3 to 5 minutes):** the user and problem; the live flow with the sample and week 2 files; one decision I am proud of; one thing I cut; one AI mistake and how it was caught; what comes next.

## 8. Not building

Email sign-up, password reset, street maps, editable rules, Excel files, teams, AI making data decisions.

## 9. Known limits

- Two different houses with the same address, city and state would be joined. We saw 1 such pair in 1,689 real New York City lots.
- A wrong ZIP inside the right state is not caught.
- A believable but wrong price from a single source is not caught.
- A demo workspace is lost if the visitor clears their browser data.
- People using the shared login see each other's work, and one of them could change its password. The demo button does not depend on it.
- Beds, baths and year built have no check for unbelievable values.
- If a source leaves dates out, its new prices always ask a person.
