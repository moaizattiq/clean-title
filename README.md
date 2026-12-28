# Clean Title

An import gate for messy property files. It joins duplicate houses, fixes what it can explain, and asks a person about the rest.

**Live:** https://clean-title.vercel.app

**Video walkthrough (4:53):** https://www.youtube.com/watch?v=cn_eOpaoWCw

Built for New Western's intern build challenge, Track 3 (Messy Property Data).

## Try it in two minutes

1. Type a name and press **Try the demo**. No account needed. Your work stays in that browser.
2. Press **Use the sample file**: 187 messy rows become 120 houses, 105 ready and 15 waiting. Accept it.
3. In **Review**, pick a price for a house, for example $341,000 for 4347 Ash Ave.
4. On **Imports**, press **Try the week 2 file**. It says $322,000 for that house again, and your price stays.
5. Open any house to see where each value came from, then download the clean list and the change log.

To use the same workspace on another device, choose **Sign in with the shared login**:

| Email | Password |
| --- | --- |
| `reviewer@example.com` | `adminunlock` |

This login is public on purpose and holds only made-up data. Everyone who uses it shares one workspace, so please do not upload anything real.

## How it decides

- **Fix it:** the same address, city or number written differently, or a gap that every other row for the house agrees on.
- **Ask a person:** the price or size is missing, hard to believe, or different between rows.
- **Let it through with a note:** a missing ZIP, beds or baths.
- **Later files:** a small, newer price change goes through. Anything bigger asks, and a person's answer is never replaced without asking.

Every change says what it was, what it became, why, and who did it. Original rows are never changed. All the rules are in [docs/PLAN.md](docs/PLAN.md).

AI has one small job in the app: it suggests what an unfamiliar column heading means, and a person confirms it. It never decides anything about a house.

## Run it

You need Node 24 or newer and a free [Supabase](https://supabase.com) project with **anonymous sign-ins** turned on. The shared login is a normal user you add by hand in Supabase.

```bash
npm install
cp .env.example .env.local   # then fill in the first three values
npm run db:migrate
npm run dev
```

## Check it

```bash
npm test
npm run typecheck
npm run lint
npm run test:e2e   # the full flow in a real browser, on the live site, at desktop and phone size
```

`npm test` needs no accounts. They run the rules on `public/samples/messy-properties.csv` and use a small Postgres inside the test run.

## Where things are

- `lib/rules`: every cleaning rule, as plain functions with no database
- `lib/server`: saving and loading, always for one signed-in user
- `db`: tables and migrations
- `app`, `components`: the screens
- `docs`: the plan, [decision log](docs/DECISION_LOG.md), [AI log](docs/AI_LOG.md), [blind test](docs/BLIND_TEST.md) and [tests on real data](docs/DATA_TESTS.md)
- [`ai-history`](ai-history/README.md): the exported history of every AI tool used

City names come from the US Census 2026 place file (`python3 scripts/build_places.py`).
