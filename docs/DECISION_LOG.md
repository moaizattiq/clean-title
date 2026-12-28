# Decision Log

Started Sunday, December 27, 2026, about 2:00 PM Central. These are the five that mattered most. All 24 are in [ALL_DECISIONS.md](ALL_DECISIONS.md), and the numbers are in [DATA_TESTS.md](DATA_TESTS.md).

## The user and the problem, in my own words

This is for anyone working at a real estate company who gets property listings from many different places, such as different brokers and other partners. The same house can show up on different listings and be slightly different, for example in price. This could lead to many problems, because the agent or the investor could make a bad decision on a bad number, or be wrong about details of the house, such as the number of bedrooms or the square footage. In our system, you can upload a file, answer a few questions, and then trust the list that comes out.

## Five decisions I made

1. **Decision (product):** Every house ends up ready or waiting for a person. **Options:** import gate, source report card, AI fix helper. **Why:** It covers the whole job in one flow, and I can explain every rule in it.
2. **Decision (product):** When sources disagree on a price, a person picks. **Options:** county wins, newest wins, most common wins, a person picks. **Why:** At 4347 Ash Ave the county row has a different price and also an impossible 45,000 sq ft. No source is always right.
3. **Decision (technical):** Two rows are the same house when the cleaned-up address, city and state match. **Options:** the id column, exact text, same specs, cleaned-up address. **Why:** 20 ids are shared by different houses, and exact text sees "Lane" and "Ln" as two homes. On real New York City sales it found the right lot 93.8% of the time.
4. **Decision (technical):** Keep the original rows and the person's decisions, and work out the clean list from them each time. **Options:** edit rows in place, save every version. **Why:** Every value can be explained, an import can be undone, and nothing good is overwritten.
5. **Decision (hosting):** Vercel with Supabase, plus a daily job that keeps the database awake. **Options:** Neon, or Supabase without the job. **Why:** Supabase gives me a database and a login together. Its free plan pauses quiet projects after a week, which could break the link before someone reviews it.

## Assumptions

- **The same address, city and state is the same house.** Unit numbers count as part of the address, so two apartments are not joined. If a file leaves units out, different apartments could be joined, and the rule would need to ask.
- **A price from $10,000 to $5,000,000 and a size from 300 to 20,000 sq ft is believable.** For land or luxury homes these limits must change.
- **One data manager works on one list.** A team would need shared workspaces and roles.

## What I cut

Sign-up and password reset, Excel files, teams, street maps, rules you can edit in the app, and AI making data decisions. None of them helps answer the main question: can I trust this list? Cutting them left time to test the rules.

## What broke

- **The first database link was refused.** A small check script showed that the app reached the database but the password was wrong. I entered it again, and the check passed.
- **A broken row gave a house 1,500 beds.** I found it by uploading a made-up broker file. A price typed as $144,000 without quotes had pushed every column over by one. That row is now rejected with a reason, and a test covers it.
- **The redesign opened pages slightly scrolled down.** Pictures of every screen showed it, and it is fixed.
- **The same file sent twice showed a message without the promised link.** The last full test on the live site found it. The link is there now.

## Hosting and cost

Vercel runs the app and Supabase holds the PostgreSQL database and login, both on the US west coast. Both are on free plans, so it costs $0 a month at this scale. The AI helper is pay per use, with a $5 cap on its key. Paid plans start at $20 a month for Vercel and $25 for Supabase.

**If 1,000 people use it tomorrow:** the AI column helper stops first. It has a limit of 200 uses a day, and after that people pick the columns from a menu. Next is the demo button: Supabase allows 30 new demos an hour from one network, so a big office could hit it. Space is fine at first. One full demo is about 0.12 MB of rows, so 1,000 demos use roughly 120 MB of the free 500 MB, plus indexes. I have not load tested it.

## If I had one more week

1. **An engine that estimates the price of each house.** If a house is listed at $250,000 but the regular price is $150,000, it should be flagged. It works the other way too: if the regular price is $250,000 and it is listed at $150,000, that could be a good deal for the agent. This comes first because an odd price that still looks normal gets through today.
2. **A workspace for a team.** Several people could review the same list together and see who made each change. That way a big real estate office could use it.
3. **Excel and other file types.** Right now we only accept CSV files. This comes third because people can already save a list as CSV.

After that, I would like to try an AI that researches good deals and shows them on their own page, so agents can find them more easily. It needs the price engine first.
