# GPT-6-Luna in Codex: review of the rules code

Exported from the tool's own saved history. Long commands, files and results are shortened, and each cut says how much was left out. GPT's private reasoning, the tool's own system messages, and its summaries of earlier parts are not included. Times are US Central.


## Task from Claude Code

You are reviewing the rules code of "Clean Title", a tool that cleans messy property CSV files. Work read-only: do not edit any file.

Binding rules: section 2 of docs/PLAN.md. Code: lib/rules/. Tests: tests/. Find places where the code breaks a rule, loses or changes data without a history entry, lets a wrong price, size or ZIP through without asking, overrides a person's decision, or crashes on odd input. Try to prove each finding by running a tiny script (for example with `npx vitest run` on a temporary test outside the repo, or by careful tracing if you cannot run code).

Reply with, most serious first, at most 10 findings. For each: severity (must fix / should fix), file and line, the exact input rows and decisions, what happens, what the rule says should happen, and whether you ran it or traced it. Then list rules you checked and found correct. Say plainly what you could not verify. No praise, no style comments.


## GPT

I’ll trace the rules in section 2 against `lib/rules/` and the existing tests, then run small read-only reproductions where possible.


**Ran:**

```
const r = await tools.exec_command({cmd:"pwd && rg --files -g 'PLAN.md' -g 'lib/rules/**' -g 'tests/**' -g 'package.json' -g 'vitest.config.*'","max_output_tokens":4000}); text(r.output);
```


Result:

```
[{"type": "input_text", "text": "Script completed\nWall time 0.1 seconds\nOutput:\n"}, {"type": "input_text", "text": "~/project/wt-rules\nlib/rules/export-csv.ts\nlib/rules/labels.ts\nlib/rules/one-house.ts\nlib/rules/clean.ts\nlib/rules/check-decision.ts\nlib/rules/types.ts\nlib/rules/read-csv.ts\nlib/rules/build-houses.ts\nlib/rules/clean-row.ts\nlib/rules/compare.ts\npackage.json\ndocs/PLAN.md\ntests/awkward-files.test.ts\ntests/later-files.test.ts\ntests/check-decision.test.ts\ntests/workspace.test.ts\ntests/helpers.ts\ntests/sample-file.test.ts\ntests/rules.test.ts\nvitest.config.mts\n"}]
```


**Ran:**

```
const results = await Promise.allSettled([
  tools.exec_command({cmd:"sed -n '1,260p' docs/PLAN.md","max_output_tokens":6000}),
  tools.exec_command({cmd:"for f in lib/rules/*.ts; do echo \"--- $f\"; nl -ba \"$f\"; done","max_output_tokens":15000}),
  tools.exec_command({cmd:"for f in tests/*.test.ts; do echo \"--- $f\"; nl -ba \"$f\"; done","max_output_tokens":12000}),
  tools.exec_command({cmd:"cat package.json && git status --short","max_output_tokens":2000})
]); for (let i=0;i<results.length;i++) text(JSON.stringify({i,result:results[i]}));
```


Result:

```
[{"type": "input_text", "text": "Script completed\nWall time 0.1 seconds\nOutput:\n"}, {"type": "input_text", "text": "Warning: truncated output (original token count: 32890)\nTotal output lines: 4\n\n{\"i\":0,\"result\":{\"status\":\"fulfilled\",\"value\":{\"chunk_id\":\"0b7b86\",\"wall_time_seconds\":0.000001916,\"exit_code\":0,\"original_token_count\":3651,\"output\":\"# Clean Title: build plan\\n\\nFinal version, after three outside reviews. Waiting for Moaiz's approval. New Western intern build challenge, Track 3 (Messy Property Data).\\nStarted Sunday, December 27, 2026, about 2:00 PM Central. Due Monday, December 28, about 2:00 PM. Target: submit tonight.\\n\\n## 1. What we are buildi
[... 42,182 more characters left out]
```


**Ran:**

```
const r = await tools.exec_command({cmd:"for f in lib/rules/clean.ts lib/rules/clean-row.ts lib/rules/one-house.ts lib/rules/compare.ts lib/rules/check-decision.ts lib/rules/types.ts; do echo \"--- $f\"; nl -ba \"$f\"; done","max_output_tokens":10000}); text(r.output);
```


Result:

```
[{"type": "input_text", "text": "Script completed\nWall time 0.1 seconds\nOutput:\n"}, {"type": "input_text", "text": "Warning: truncated output (original token count: 10027)\nTotal output lines: 731\n\nWarning: truncated output (original token count: 12714)\nTotal output lines: 916\n\n--- lib/rules/clean.ts\n     1\timport places from \"@/data/us-places.json\";\n     2\t\n     3\tconst PLACES = places as Record<string, string[]>;\n     4\tconst realCities = new Map(Object.entries(PLACES).map(([state, names]) => [state, new Set(names)]));\n     5\t\n     6\tconst tidy = (text: string) => text.trim().replace(/\\s+/g, \" \");\n     7\texport const isBlank = (text: string) => /^(|-|n\\/?a|none|
[... 41,836 more characters left out]
```


**Ran:**

```
const r = await tools.exec_command({cmd:"nl -ba lib/rules/one-house.ts","max_output_tokens":7000}); text(r.output);
```


Result:

```
[{"type": "input_text", "text": "Script completed\nWall time 0.0 seconds\nOutput:\n"}, {"type": "input_text", "text": "     1\timport { cityLabel } from \"./clean\";\n     2\timport type { CleanRow } from \"./clean-row\";\n     3\timport { FIELD_NAMES, NORMAL_RANGE, money, show } from \"./labels\";\n     4\timport type { AskField, AskReason, Change, Decision, House, HouseField, HouseValues, Option, Question, RuleId } from \"./types\";\n     5\t\n     6\t/** Rule 6: these come from the most common value. */\n     7\tconst VOTE_FIELDS = [\n     8\t  \"property_type\", \"beds\", \"baths\", \"year_built\", \"lot_sqft\", \"arv_estimate\", \"repair_estimate\", \"rent_estimate_monthly\",\n     9\t]
[... 20,653 more characters left out]
```


**Ran:**

```
const r = await tools.exec_command({cmd:"nl -ba lib/rules/build-houses.ts && nl -ba lib/rules/clean-row.ts | sed -n '86,180p'","max_output_tokens":6500}); text(r.output);
```


Result:

```
[{"type": "input_text", "text": "Script completed\nWall time 0.1 seconds\nOutput:\n"}, {"type": "input_text", "text": "     1\timport { cleanCity, cleanState, isRealCity, learnDateOrders } from \"./clean\";\n     2\timport { cleanRow, withFullAddressSplit, type CleanRow } from \"./clean-row\";\n     3\timport { addRows, applyDecision, describeHouse, newHouse, type HouseSoFar } from \"./one-house\";\n     4\timport type { CoreField, Decision, House, ImportInput, RejectedRow, Result, Stats } from \"./types\";\n     5\t\n     6\texport { FIELD_NAMES } from \"./labels\";\n     7\t\n     8\tconst CORE_FIELDS: CoreField[] = [\"list_price\", \"sqft\", \"zip\", \"beds\", \"baths\"];\n     9\t\n    1
[... 9,273 more characters left out]
```


## GPT

I’ve found a likely history gap in whitespace normalization and am checking the rule tests plus the import/decision paths for more serious failures.


**Ran:**

```
const r = await tools.exec_command({cmd:"npx vitest run","yield_time_ms":30000,"max_output_tokens":3500}); text(r.output);
```


Result:

```
[{"type": "input_text", "text": "Script completed\nWall time 0.3 seconds\nOutput:\n"}, {"type": "input_text", "text": "failed to load config from ~/project/wt-rules/vitest.config.mts\n\n\u23af\u23af\u23af\u23af\u23af\u23af\u23af Startup Error \u23af\u23af\u23af\u23af\u23af\u23af\u23af\u23af\nError: EPERM: operation not permitted, open '~/project/wt-rules/node_modules/.vite-temp/vitest.config.mts.timestamp-1798409528409-f5115fa43f5648.mjs'\n    at async open (node:internal/fs/promises:1360:25)\n    at async Object.writeFile (node:internal/fs/promises:2104:14)\n    at async loadConfigFromBundledFile (file://~/project/wt-rules/node_modules/vite/dist/node/chunks/node.js:39838:3)\n    at async bu
[... 967 more characters left out]
```


**Ran:**

```
const r = await tools.exec_command({cmd:"nl -ba tests/later-files.test.ts && nl -ba tests/rules.test.ts | sed -n '1,150p' && nl -ba lib/rules/clean-row.ts | sed -n '44,75p'","max_output_tokens":8500}); text(r.output);
```


Result:

```
[{"type": "input_text", "text": "Script completed\nWall time 0.1 seconds\nOutput:\n"}, {"type": "input_text", "text": "Warning: truncated output (original token count: 9371)\nTotal output lines: 557\n\n     1\timport { readFileSync } from \"node:fs\";\n     2\timport { describe, expect, test } from \"vitest\";\n     3\timport { buildHouses } from \"@/lib/rules/build-houses\";\n     4\timport { describeEffect, sourceTrends } from \"@/lib/rules/compare\";\n     5\timport { applyMatches, readCsv } from \"@/lib/rules/read-csv\";\n     6\timport type { Decision, Field, House, ImportInput, Stats } from \"@/lib/rules/types\";\n     7\timport { file } from \"./helpers\";\n     8\t\n     9\ttype Row
[... 35,803 more characters left out]
```


## GPT

## Findings

1. **Must fix — later bad price, size, or ZIP changes are silently ignored.** [one-house.ts](~/project/wt-rules/lib/rules/one-house.ts:82) and [one-house.ts](~/project/wt-rules/lib/rules/one-house.ts:86). Input: first file has `1 Oak St, Dallas, TX, 200000, 1500, 75201`; later file has the same house with `9999999, 45000, 30301`; no decisions. The later values are logged as discarded, but they don’t enter `pending`, so the house has no questions or “change pending” flag. Rules 7, 10, and 14 say these unbelievable or different incoming values should ask a person while the trusted values stay in use. **Traced; not run.** The existing later-file tests explicitly expect junk values to be ignored, which conflicts with section 2.

2. **Should fix — numeric whitespace cleanup changes values without a history entry.** [clean-row.ts](~/project/wt-rules/lib/rules/clean-row.ts:48) and [clean-row.ts](~/project/wt-rules/lib/rules/clean-row.ts:92). Input row: `1 Oak St, Dallas, TX, " 200000 ", " 1500 "`; no decisions. `raw()` trims the values before `Number(raw(field))` checks whether a format fix is needed, so price and size are output as `200000` and `1500` without corresponding format changes. Rule 2 says space cleanup is logged. **Traced; not run.**

## Rules checked and found correct

Same-house matching and unit separation; city typo handling for real, uniquely matched, ambiguous, and unknown cities; date-order learning; initial price and size range checks; initial price-above-ARV review; within-file price/size/ZIP disagreement; gap filling and small-field voting; newest-row listing details; missing and short ZIP treatment; row rejection; recorded person decisions; and tested later-file price thresholds and turned-down-price notices.

## Could not verify

I could not run Vitest: it failed at startup because it could not write its temporary config under `node_modules/.vite-temp`. No files were edited. I also did not independently validate the Census city data or the ZIP-to-state prefix table against external source data.
