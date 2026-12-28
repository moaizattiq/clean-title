# GPT-6-Luna in Codex: review of the plan

Codex did not keep a saved session for this one, so this is the full answer it gave. The task it got is in `claude-code.md`.

## 1. Expected score from this plan

- **Concept grasp: 16/25.** It identifies the core data problems, but several rules rely on undefined terms such as “good values,” “same cleaned address,” and “ZIP that fits the state.”
- **AI creativity and verification: 12/25.** AI has several jobs, but the plan does not show how its output will be checked before it ships. A second AI reviewer is not evidence of verification.
- **Independence and shipping: 7/20.** The live app, database, auth, deployment, and full-flow work are compressed into 2 hours 15 minutes.
- **Product judgment: 5/15.** The core flow is buried under accounts, AI, motion, external tests, and a large feature set.
- **Code quality: 6/15.** The pure-function approach and tests are sensible, but the plan’s scope leaves little time to integrate or inspect generated code.

**Expected total: 46/100**, assuming the plan is followed as written.

## 2. Numbers checked against the CSV

- **187 rows:** correct.
- **120 houses; 30 multi-row houses using 97 rows:** not established by the rules as written. Case and punctuation normalization alone gives **126 groups, 30 multi-row groups, and 91 rows in those groups**. Suffix/direction cleanup and city correction could change that result, but their exact mappings aren’t specified.
- **Price bad rows: 10:** matches the stated thresholds when formatted prices are parsed as numbers. These are the `$12`, `$1,200`, and `$9,999,999` entries.
- **Size bad rows: 16:** matches **10 out-of-range values plus 6 blanks**.
- **ZIP bad rows: 27:** matches after stripping ZIP+4 suffixes: **12 blank ZIPs and 15 four-digit ZIPs**.
- **Missing beds: 20; missing baths: 21:** both correct.
- **Ready on arrival, waiting, filled counts, price disagreement count, and source problem counts:** I could not verify these from the stated rules. “Problem” is not defined for the source counts, and the house-level fill and readiness calculations depend on unresolved matching and consensus rules.

## 3. Brief requirements missed or only half covered

- **Must fix — “Your AI interaction history. Export or share link from every AI tool you used.”** The plan mentions cleaned AI history, but not an export or share link for every tool. The AI log template also requires a full-history link or file path.
- **Must fix — “Your name, email, and resume or LinkedIn profile URL.”** The final checklist is not listed in the plan’s submission deliverables.
- **Must fix — “A 3 to 5 minute video walkthrough.”** A video is scheduled, but the plan does not account for the required walkthrough content: live core flow, a decision, a cut, an AI mistake caught, and next steps.
- **Should fix — “Every change to a record should be explainable later. Who or what changed it, from what, to what, and why.”** The history design omits an explicit actor identity model for decisions beyond a name field, and does not specify how rejected rows or whole-house decisions are represented.
- **Should fix — “Data survives a page refresh and a redeploy.”** Persistence is proposed, but no clear acceptance check covers redeploy survival; the planned flow tests refresh only.
- **Should fix — “A public or shared repo with a README a stranger can follow.”** README is planned, but the schedule does not explicitly include publishing/sharing the repo or confirming the stranger path works.

## 4. Conflicting, ambiguous, or brittle rules

- **Must fix — City correction can merge different places.** Input: `Kansas Cty`, state `MO`, alongside `Kansas City` and a real nearby city with a one-character difference. If the more frequent name is selected solely by edit distance and count, the typo rule can silently reassign a legitimate city. Add a fixed city candidate list or require review when the match is not unambiguous.
- **Must fix — Price validation treats an estimate as a hard ceiling.** Input: `list_price=400000`, `arv_estimate=350000`. The row becomes “bad” even though ARV is explicitly an estimate. Flag the mismatch as suspicious and send it to review; don’t define it as invalid.
- **Must fix — Agreement is underspecified.** Input: same house has two plausible prices, `$128,000` and `$129,000`, plus an invalid `$9,999,999`. “All its good values agree” does not say whether to fill from the two close values, or whether disagreement sends the house to a person. Define exact agreement or a tolerance.
- **Should fix — Date separator inference breaks on mixed data.** Input: `03/04/2026` and `17/04/2026`. The second date proves day-first, but the plan’s “first number over 12” and “second number over 12” wording can be read as contradictory evidence across the file. State how evidence is aggregated and what happens with conflicting evidence.
- **Should fix — “Up to 20% either way” needs a boundary definition.** Input: old price `$240,000`, new price `$288,000`. Is exactly +20% accepted? Define the calculation against the old price and include boundary tests.
- **Should fix — ZIP “fit the state” is undefined.** Input: a five-digit ZIP valid in another state. The rule does not say which ZIP-to-state source or mapping is used.

## 5. Five biggest risks, worst first

1. **Must fix — Scope exceeds 4–6 focused hours.** Cut auth, AI helper, cron job, Motion, external tests, and separate PR branches; ship one demo flow.
2. **Must fix — Rule ambiguities make the expected numbers hard to reproduce.** Write precise normalization and field decision rules, then verify each number with one small script before building UI.
3. **Must fix — Integration risk is understated.** Three branches, database, RLS, deployment, and live tests in 135 minutes is not credible. Use one repo/branch and one owner-driven vertical slice.
4. **Should fix — The video cannot explain 13 rules plus a product tour in 3–5 minutes.** Group rules into a few principles and show representative cases; keep a concise rule summary in the README.
5. **Should fix — AI history and submission evidence can be incomplete.** Keep a running tool/model log and save exports as work happens; reserve the final checklist explicitly.

## 6. Cut or simplify

Drop the AI column helper, sign-in, daily job, separate agent branches, external real-data tests, animated lot map, and undo. Keep the demo import, transparent rules, review/approve/edit/reject, persistence, export, tests, mobile layout, logs, and deployed URL. Use a single sample workflow and a short explanation of each rule in the UI or README so the video can focus on representative decisions.

## 7. Three changes with the largest score impact

1. **Must fix — Narrow to one complete deployed flow** and prove import → review → persist → export works.
2. **Must fix — Make every rule deterministic and explainable**, especially matching, consensus, price validation, date parsing, and ZIP validation.
3. **Must fix — Build verification into the AI workflow:** record actual AI contributions, catch and document a concrete AI error, and show the exact test or data check that caught it.

**Could not verify:** any claim about real NYC lots or permits, and house-level fill/readiness/source-problem totals that depend on the plan’s not-yet-defined rules.