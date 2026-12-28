# AI Log

## Tools I used

- **Claude Code (Claude Opus 5.6):** research, plan, code, tests and design. Three helper agents built the rules, the server and the screens, each in its own branch. Two more reviewed the plan.
- **GPT-6-Luna in Codex:** reviewed the plan and the rules code.
- **Gemini in the Antigravity command line tool:** wrote a messy test file with a hidden answer key. It never saw our rules.
- **Skills used in Claude Code:** Superpowers, Ponytail, Matt Pocock's skills, BMad, UI/UX Pro Max, Taste, Impeccable, Karpathy guidelines, and 8 from ECC.
- **Inside the app:** Gemini 3.1 Flash-Lite through OpenRouter suggests column names. A person confirms each one.

## Three prompts that mattered

1. **The opening prompt.** I asked for research, a comparison of the tracks and a plan before any code, and said I must be able to explain every rule. It gave me three product ideas to choose from.
2. **"Import gate. I write the timed plan for one import, review and export flow."** I picked this from the three. It became the plan, and I approved the rules before any code was written.
3. **I asked if a real public list could test the rules, and then for one from where the company is based.** We checked New York City sales and Irving, TX permits. New York showed a gap in the address rule.

## Where the AI was wrong

We caught 19 mistakes. The last one turned up while recording the video, so the video still shows 18. All of them are in [AI_MISTAKES.md](AI_MISTAKES.md). These four taught me the most:

| What it did | How we caught it | What changed |
| --- | --- | --- |
| Its address rule saw "135th Street" and "135 Street" as different streets. | I asked for a test on real data. The rule found only 73.9% of New York City homes. | A new rule. It scored 93.8% on homes we had not looked at before. |
| Its plan let a later file replace a price a person had picked. | Two reviewers gave the example: pick $341,000, and the next file says $345,000. | A person's price never changes without asking. |
| Its typo rule could turn one real city into another, such as Justin, TX into Austin, TX. | All three plan reviews raised it. | Cities on the US Census list are never changed. |
| The review screen gave a junk $9,999,999 price the big green button. | Clicking through the app in a browser. | Junk values get a plain "Use anyway" button. |

## How I verified the work

- **Numbers first.** The right answers for the sample file were written as tests before the rules existed. No agent was allowed to change them. There are now 293 tests.
- **A hidden test.** Gemini's file scored 49 of 60 houses joined correctly the first time, with 0 wrong values let through. See [BLIND_TEST.md](BLIND_TEST.md).
- **Real data.** The address rule ran on New York City and Irving records outside the app. See [DATA_TESTS.md](DATA_TESTS.md).
- **A second company's AI.** GPT reviewed the rules code. Each of its claims was checked before anything changed.
- **The live site.** A browser test runs the whole flow at desktop and phone size. We also tried bad files, 5,000 rows, two separate demos and a heading that tried to give the AI orders. It was ignored.

## What I did without AI

AI generated the code. I made the product decisions.

- **The project:** I decided which project to do, and I shaped the plan by answering a lot of questions before the agents started building.
- **Testing on real data:** I asked the AI to test on real data, both in Irving and in New York City. We found real gaps in the rules we had at first, and made new rules from what we found.
- **Reviews:** I had separate agents review the plan, and I read through their reviews and findings.
- **The database:** AI recommended Neon. I chose Supabase. Both are Postgres, but I prefer Supabase for its features and how easy it is to use.
- **A person's pick stays:** If a house has two prices and a person decides which one is right, a later list cannot change it, even if the wrong price shows up again.

One thing I would not leave to AI alone is reviewing the code. I reviewed it myself.

## Full history

The exports for Claude Code, its helper agents, GPT and Gemini are in [ai-history](../ai-history/README.md). Private details were removed, long outputs were shortened, and nothing was reworded. Codex kept no saved session for the plan review, so that file is its full answer.
