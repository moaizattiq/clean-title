# Clean Title

An import gate for messy property files. It joins duplicate houses, fixes what it can explain, and asks a person about the rest.

**Live:** https://clean-title.vercel.app (type a name and press "Try the demo", no account needed)

Built for New Western's intern build challenge, Track 3 (Messy Property Data).

## Run it

You need Node 24 or newer and a free [Supabase](https://supabase.com) project with **anonymous sign-ins** turned on.

```bash
npm install
cp .env.example .env.local   # then fill in the three values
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
- `docs`: plan, decision log, AI log and the [blind test](docs/BLIND_TEST.md)

City names come from the US Census 2026 place file (`python3 scripts/build_places.py`).
