# Claude helper agent: Build all cleaning rules

Exported from the tool's own saved history. Long commands, files and results are shortened, and each cut says how much was left out. Claude's private reasoning, the tool's own system messages, and its summaries of earlier parts are not included. Times are US Central.


## Task from Claude Code

Your full instructions are in ~/scratch/briefs/rules.md. Read that file first and follow it completely.

Setup is already done for you: your own project copy (git worktree) is "~/project/wt-rules", already on branch block-2-rules from the right commit, with npm packages installed. Skip the "FIRST" setup steps. Work ONLY in that folder; the sibling folders clean-title, wt-server and wt-screens belong to others. Never use git stash or switch branches. Use absolute paths, since your shell may reset to another folder.


**Ran a command:** Read the brief and list the project

```
cat ~/scratch/briefs/rules.md; cd "~/project/wt-rules" && git status | head; git log --oneline | head; git ls-files | head -150
```


Result:

```
You are building the rules part of "Clean Title", a Next.js + TypeScript app that cleans messy property CSV files. You are in your own git worktree. Two other agents work at the same time on the server and the screens.

READ FIRST: docs/PLAN.md (section 2 is the approved rules, word for word binding), lib/rules/*, tests/*. The owner is a [personal detail removed] who must explain every rule on video, so code must be short, plain and readable. No clever tricks. Do not invent rules; if the plan is silent, choose the option that asks a person or leaves a note, and tell me.

FIRST check `git log --oneline -3`: the base must include "Fix the shared types, tables and action names for block 2". If not, `git fetch origin && git reset --hard origin/main`. Then `git switch -c block-2-rules` and `npm ci`.

YOU OWN: lib/rules/**, tests/rules.test.ts, tests/sample-file.test.ts, new tests/later-files.
[... 7,402 more characters left out]
```


**Ran a command:** Read plan and logs

```
cd "~/project/wt-rules" && cat docs/PLAN.md AGENTS.md; cat docs/AI_LOG.md docs/DECISION_LOG.md
```


**Ran a command:** Read rule types, reader, cleaner

```
cd "~/project/wt-rules" && cat lib/rules/types.ts lib/rules/read-csv.ts lib/rules/clean.ts
```


**Ran a command:** Read house builder

```
cd "~/project/wt-rules" && cat lib/rules/build-houses.ts lib/rules/check-decision.ts lib/rules/export-csv.ts
```


**Ran a command:** Read tests and server workspace

```
cd "~/project/wt-rules" && cat tests/*.ts; cat lib/server/workspace.ts
```


**Ran a command:** Show the sample file and run tests

```
cd "~/project/wt-rules" && cat public/samples/messy-properties.csv; head -c 600 data/us-places.json; cat package.json; npx vitest run 2>&1 | tail -15
```


Result:

```
/** Every column we understand. The names match New Western's sample file. */
export const FIELDS = [
  "record_id", "id", "address", "city", "state", "zip", "property_type", "beds", "baths", "sqft",
  "year_built", "lot_sqft", "list_price", "arv_estimate", "repair_estimate", "rent_estimate_monthly",
  "days_listed", "status", "source", "listed_date",
] as const;
export type Field = (typeof FIELDS)[number];

/** A house cannot be identified or trusted without these columns. */
export const REQUIRED_FIELDS: Field[] = ["address", "city", "state", "list_price", "sqft"];

/** One row exactly as it arrived, with its headings already matched to our fields. */
export type SourceRow = {
  id: string;
  rowNumber: number;
  values: Partial<Record<Field, string>>;
};

export type ImportInput = { id: string; fileName: string; rows: SourceRow[] };

/** The facts we keep about one house. The address,
[... 16,061 more characters left out]
```


Result:

```
import {
  PRICE_RANGE, SIZE_RANGE, addressKey, addressLabel, cityLabel, cleanCity, cleanDate, cleanNumber, cleanState,
  cleanText, cleanZip, fixCity, isBetween, isRealCity, isUsableAddress, learnDateOrders, type CityFix, type DateOrder,
} from "./clean";
import type {
  AskField, AskReason, Change, CoreField, Decision, Field, House, HouseField, HouseValues, ImportInput, Option,
  Question, RejectedRow, Result, RuleId, SourceRow, Stats,
} from "./types";

type RowFix = { field: Change["field"]; from: string; to: string; rule: RuleId; why: string };

/** One row after cleaning. `doubts` holds values we read but do not believe. */
type CleanRow = {
  id: string;
  source: string;
  address: string;
  city: string;
  cityFix: CityFix;
  state: string;
  houseKey: string;
  values: HouseValues;
  doubts: Partial<Record<"list_price" | "sqft" | "zip", string>>;
  fixes: RowFix[];
};

const NU
[... 19,853 more characters left out]
```


Result:

```
# Clean Title: build plan

Final version, after three outside reviews. Waiting for Moaiz's approval. New Western intern build challenge, Track 3 (Messy Property Data).
Started Sunday, December 27, 2026, about 2:00 PM Central. Due Monday, December 28, about 2:00 PM. Target: submit tonight.

## 1. What we are building

**For:** a data manager at a property company who imports listing files from five sources and has to answer for the numbers.

**Promise:** upload a messy file, and in one screen see what arrived, what was fixed, what needs a person, and how good the file was. Every value can explain itself.

**Main flow:** press "Try the demo" and enter a name → upload a file or use the sample → preview → accept → decide the waiting houses one at a time → export.

**What makes it different:** it does not merge houses that only look alike. In the sample file, matching on specs would turn 120
[... 26,351 more characters left out]
```


Result:

```
import type { Field, ImportInput } from "@/lib/rules/types";

const BASE: Partial<Record<Field, string>> = {
  address: "10 Oak St", city: "Dallas", state: "TX", zip: "75201", property_type: "Single Family",
  beds: "3", baths: "2", sqft: "1500", year_built: "1990", lot_sqft: "6000", list_price: "200000",
  arv_estimate: "300000", repair_estimate: "30000", rent_estimate_monthly: "1800", days_listed: "5",
  status: "Active", source: "Partner Feed", listed_date: "2026-05-01",
};

/** Builds a small file. Each row starts as a good house and changes only the fields given. */
export function file(rows: Partial<Record<Field, string>>[], id = "import-1"): ImportInput {
  return {
    id,
    fileName: `${id}.csv`,
    rows: rows.map((row, i) => ({ id: `${id}:${i + 1}`, rowNumber: i + 1, values: { ...BASE, ...row } })),
  };
}
import { describe, expect, test } from "vitest";
import { buildHouses
[... 25,999 more characters left out]
```


Result:

```
record_id,id,address,city,state,zip,property_type,beds,baths,sqft,year_built,lot_sqft,list_price,arv_estimate,repair_estimate,rent_estimate_monthly,days_listed,status,source,listed_date
R0001,P004,2765 Walnut Dr,Dallas,TX,75236,Single Family,4,1.5,2035,1965,5169,147000,259000,21000,2630,78,Active,Partner Feed,17-11-2026
R0002,P018,2685 Juniper Ct,Fort Worth ,TX,76148,Townhouse,2,2.5,,1988,12666,159000,207000,29000,1620,2,New,county_records,5/25/2026
R0003,P118,5085 Poplar Blvd,ATLANTA,GA,30361,Single Family,4,,2470,2013,7593,144000,213000,27000,1850,18,New,manual entry,2026-03-09
R0004,P041,7470 Poplar Dr,Dallas,TX,75236,Single Family,,2,120,1973,5684,189000,360000,27000,3840,46,New,county_records,11/24/2026
R0005,P006,9678 Magnolia Ct,Atlanta,GA,,Single Family,4,2,2470,2013,7593,"$144,000.0",213000,27000,1850,18,New,agent spreadsheet,02-04-2026
R0006,P081,1327 Hickory Ct,Dallas,TX
[... 26,485 more characters left out]
```


**Ran a command:** Check how other code uses the rules, and the city list format

```
cd "~/project/wt-rules" && grep -rnE "rules/|warnings|formatFixes|questions|flags|notices|changes" app components lib/server lib/format.ts | grep -v "^lib/server/workspace"; cat components/review-card.tsx scripts/build_places.py .github/workflows/checks.yml; node -e '
const p=require("./data/us-places.json");
console.log(p.MO.filter(x=>/^(st|saint|ste) /.test(x)).slice(0,5),p.NC.filter(x=>/winston/.test(x)),p.CO.filter(x=>/ca.on/.test(x)),p.TX.filter(x=>/^mck|desoto|de soto/.test(x)));
const odd=new Set();for(const s in p)for(const c of p[s])for(const w of c)if(!/[a-z ]/.test(w))odd.add(w);console.log([...odd]);
for(const s in p)for(const c of p[s])if(/\b(ft|mt|saint)\b/.test(c))console.log(s,c)' | head -40; sed -n 1,40p node_modules/papaparse/package.json | grep version
```


**Ran a command:** Probe how the CSV library treats awkward input

```
cd "~/project/wt-rules" && cat > ~/scratch/papa-probe.cjs <<'E'
const Papa=require(process.argv[2]+"/node_modules/papaparse");
const t={dup:"a,a,b\n1,2,3",blankfirst:"\n\na,b\n1,2",long:"a,b\n1,2,3\n4,5,",short:"a,b\n1",openq:'a,b\n1,"x\n2,y\n3,z',badq:'a,b\n"x"y,2\n3,4',midq:'a,b\n12" pipe,2',semi:"a;b\n1,575;2\n1,5;3",crlf:"a,b\r\n1,2\r\n",cr:"a,b\r1,2\r",empty:"",hdr:"a,b\n",one:"a\n1",blankhead:"a,b,\n1,2,",proto:"__proto__,constructor\n1,2"};
for(const k in t){const r=Papa.parse(t[k],{header:true,skipEmptyLines:"greedy"});console.log(k,JSON.stringify(r.data),JSON.stringify(r.meta.fields),r.meta.delimiter,JSON.stringify(r.errors))}
E
node ~/scratch/papa-probe.cjs "$PWD"
```


Result:

```
app/(app)/imports/page.tsx:34:          <a href="/export/changes" download className="button-plain">Download change log</a>
app/(app)/imports/[id]/page.tsx:7:import { FIELD_NAMES } from "@/lib/rules/build-houses";
app/(app)/imports/[id]/page.tsx:8:import type { CoreField } from "@/lib/rules/types";
app/(app)/review/page.tsx:4:import type { AskField, House } from "@/lib/rules/types";
app/(app)/review/page.tsx:10:const rank = ({ questions: [question] }: House) => ORDER.indexOf(question.field) * 2 + (question.reason === "disagree" ? 0 : 1);
components/review-queue.tsx:4:import type { House } from "@/lib/rules/types";
components/review-queue.tsx:13:    <ReviewCard key={`${house.key}:${house.questions[0].field}`} house={house}
app/export/[kind]/route.ts:2:import { exportChanges, exportHouses } from "@/lib/rules/export-csv";
app/export/[kind]/route.ts:8:  if (kind !== "houses" && kind !== "cha
[... 5,978 more characters left out]
```


Result:

```
Duplicate headers found and renamed.
dup [{"a":"1","a_1":"2","b":"3"}] ["a","a_1","b"] , []
blankfirst [{"a":"1","b":"2"}] ["a","b"] , []
long [{"a":"1","b":"2","__parsed_extra":["3"]},{"a":"4","b":"5","__parsed_extra":[""]}] ["a","b"] , [{"type":"FieldMismatch","code":"TooManyFields","message":"Too many fields: expected 2 fields but parsed 3","row":0},{"type":"FieldMismatch","code":"TooManyFields","message":"Too many fields: expected 2 fields but parsed 3","row":1}]
short [{"a":"1"}] ["a","b"] , [{"type":"Delimiter","code":"UndetectableDelimiter","message":"Unable to auto-detect delimiting character; defaulted to ','"},{"type":"FieldMismatch","code":"TooFewFields","message":"Too few fields: expected 2 fields but parsed 1","row":0}]
openq [{"a":"1","b":"x\n2,y\n3,z"}] ["a","b"] , [{"type":"Quotes","code":"MissingQuotes","message":"Quoted field unterminated","row":1,"index":7}]
badq [{"a"
[... 1,100 more characters left out]
```


**Ran a command:** Write later-file tests first and watch them fail

```
cd "~/project/wt-rules" && cat > tests/later-files.test.ts <<'E'
import { describe, expect, test } from "vitest";
import { buildHouses } from "@/lib/rules/build-houses";
import { describeEffect, sourceTrends } from "@/lib/rules/compare";
import type { Decision, Field, House, Stats } from "@/lib/rules/types";
import { file } from "./helpers";

type Row = Partial<Record<Field, string>>;
const KEY = "10 oak st|dallas|TX";

/** Every file is a list of rows. They are accepted in this order as import-1, import-2 and so on. */
const files = (...lists: Row[][]) => lists.map((rows, i) => file(rows, `import-${i + 1}`));
const build = (lists: Row[][], decisions: Decision[] = []) => buildHouses(files(...lists), decisions);
const only = (lists: Row[][], decisions: Decision[] = []) => build(lists, decisions).houses[0];

/** A newer row than the one in the first file, which is $200,000 listed on May 1. */
const newer = (row: Row): Row => ({ listed_date: "2026-06-01", ...row });

let clock = 0;
const decide = (change: Partial<Decision>): Decision => ({
  id: `d${++clock}`, houseKey: KEY, field: "list_price", action: "approve", value: "341000",
  rowIds: ["import-1:1", "import-1:2"], by: "Maria", at: new Date(Date.UTC(2026, 11, 27, 12, clock)).toISOString(), ...change,
});
const twoPrices: Row[] = [{ list_price: "322000", arv_estimate: "" }, { list_price: "341000", arv_estimate: "" }];

describe("rule 13: a small, newer price change goes through", () => {
  test.each([
    ["exactly 20% down"
[... 17,688 more characters left out]
```


Result:

```
Tests  42 failed | 19 passed (61)
     × a big price jump 2ms
     × a different arv_estimate is logged and the saved one stays 0ms
     × a different baths is logged and the saved one stays 0ms
     × a different beds is logged and the saved one stays 0ms
     × a different lot_sqft is logged and the saved one stays 0ms
     × a different rent_estimate_monthly is logged and the saved one stays 0ms
     × a different sqft 0ms
     × a different year_built is logged and the saved one stays 0ms
     × a different zip 0ms
     × a file that disagrees with itself asks 0ms
     × a later file cannot change how an earlier city was read 0ms
     × a later file never makes a ready house wait 0ms
     × a listing date that is missing asks 0ms
     × a listing date that is older asks 0ms
     × a listing date that is the same day asks 0ms
     × a missing status is filled and logged 0ms
     × a n
[... 4,791 more characters left out]
```


**Ran a command:** Write the row cleaner and one-house rules

```
cd "~/project/wt-rules" && 
cat > lib/rules/labels.ts <<'E'
import { PRICE_RANGE, SIZE_RANGE } from "./clean";
import type { Change } from "./types";

export const FIELD_NAMES: Record<Change["field"], string> = {
  list_price: "Price", sqft: "Size", zip: "ZIP", beds: "Beds", baths: "Baths", property_type: "Type",
  year_built: "Year built", lot_sqft: "Lot size", arv_estimate: "ARV", repair_estimate: "Repair estimate",
  rent_estimate_monthly: "Rent estimate", days_listed: "Days listed", status: "Status", listed_date: "Listing date",
  address: "Address", city: "City", state: "State", house: "House",
};

export const money = (value: number) => `$${value.toLocaleString("en-US")}`;
const size = (value: number) => `${value.toLocaleString("en-US")} sq ft`;

/** A value the way a person would write it. */
export const show = (field: string, value: string) =>
  field === "list_price" ? money(Number(value)) : field === "sqft" ? size(Number(value)) : value;

export const NORMAL_RANGE = {
  list_price: `${money(PRICE_RANGE.low)} to ${money(PRICE_RANGE.high)}`,
  sqft: `${SIZE_RANGE.low} to ${size(SIZE_RANGE.high)}`,
};
E
cat > lib/rules/clean-row.ts <<'E'
import {
  PRICE_RANGE, SIZE_RANGE, addressKey, addressLabel, cityLabel, cleanCity, cleanDate, cleanNumber, cleanState,
  cleanText, cleanZip, fixCity, isBetween, isBlank, isUsableAddress, type CityFix, type DateOrder,
} from "./clean";
import type { Change, Field, HouseField, HouseValues, RejectedRow, RuleId, SourceRow } from "./type
[... 22,799 more characters left out]
```


Result:

```
(Bash completed with no output)
```


**Ran a command:** Rebuild the file loop, add compare helpers, run checks

```
cd "~/project/wt-rules" && 
python3 - <<'E'
import re
p='lib/rules/build-houses.ts'; s=open(p).read()
i=s.index("function countStats"); i=s.rindex("// ---------- Totals",0,i)
stats=s[i:]
stats=stats.replace('for (const { field } of rows.flatMap((row) => row.fixes)) formatFixes','for (const { field } of rows.flatMap((row) => row.fixes.filter((fix) => fix.to !== null))) formatFixes')
head='''import { cityLabel, cleanCity, cleanState, isRealCity, learnDateOrders } from "./clean";
import { cleanRow, type CleanRow } from "./clean-row";
import { addRows, applyDecision, describeHouse, newHouse, type HouseSoFar } from "./one-house";
import type { CoreField, Decision, House, ImportInput, RejectedRow, Result, Stats } from "./types";

export { FIELD_NAMES } from "./labels";

const CORE_FIELDS: CoreField[] = ["list_price", "sqft", "zip", "beds", "baths"];

/**
 * Turns original rows and human decisions into the clean list. Same input, same output.
 * `imports` must be in the order they were accepted.
 */
export function buildHouses(imports: ImportInput[], decisions: Decision[]): Result {
  const active = new Set(imports.flatMap((file) => file.rows.map((row) => row.id)));
  const usable = decisions
    .filter((decision) => decision.rowIds.every((id) => active.has(id)))
    .sort((a, b) => a.at.localeCompare(b.at));

  const arrival = readFiles(imports, []);
  const now = usable.length > 0 ? readFiles(imports, usable) : arrival;
  return { houses: now.houses, rejectedRows: now.rejectedRow
[... 6,200 more characters left out]
```


Result:

```
app/(app)/imports/[id]/page.tsx(12,54): error TS2304: Cannot find name 'PageProps'.
app/export/[kind]/route.ts(6,58): error TS2304: Cannot find name 'RouteContext'.
app/layout.tsx(12,50): error TS2304: Cannot find name 'LayoutProps'.

 RUN  v5.1.2 ~/project/wt-rules


 Test Files  4 passed (4)
      Tests  141 passed (141)
   Start at  15:58:48
   Duration  3.42s (tests 85%, import 9%, transform 5%)
```


**Ran a command:** Commit, then write awkward-file tests and watch them fail

```
cd "~/project/wt-rules" && git add -A && git commit -qm "Read later files in order: small price changes, questions, notices and gaps (rules 13 to 16)

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" &&
cat > tests/awkward-files.test.ts <<'E'
import { describe, expect, test } from "vitest";
import { buildHouses } from "@/lib/rules/build-houses";
import {
  addressKey, addressLabel, cityLabel, cleanCity, cleanDate, cleanNumber, cleanZip, isRealCity, isUsableAddress, learnDateOrders,
} from "@/lib/rules/clean";
import { applyMatches, matchHeadings, readCsv } from "@/lib/rules/read-csv";
import type { Field } from "@/lib/rules/types";
import { file } from "./helpers";

const read = (text: string) => {
  const result = readCsv(text);
  if (!result.ok) throw new Error(result.message);
  return result;
};
const message = (text: string) => {
  const result = readCsv(text);
  return result.ok ? "" : result.message;
};
const housesIn = (text: string) => {
  const { rows, matches } = read(text);
  const input = rows.map((row, i) => ({ id: `r${i + 1}`, rowNumber: i + 1, values: applyMatches(row, matches) }));
  return buildHouses([{ id: "f", fileName: "f.csv", rows: input }], []).houses;
};
const one = (row: Partial<Record<Field, string>>) => buildHouses([file([row])], []).houses[0];

const HEAD = "address,city,state,list_price,sqft";
const GOOD = "1 Oak St,Dallas,TX,200000,1500";

describe("headings", () => {
  test.each([
    ["Asking Price", "list_price"], ["price", "list_pri
[... 8,158 more characters left out]
```


Result:

```
× Asking Price is list_price 6ms
     × price is list_price 0ms
     × Street Address is address 0ms
     × Property Address is address 0ms
     × Living Area is sqft 1ms
     × Square Feet is sqft 0ms
     × Sq. Ft. is sqft 0ms
     × Zip Code is zip 0ms
     × postal code is zip 0ms
     × Bedrooms is beds 0ms
     × BR is beds 0ms
     × Bathrooms is baths 0ms
     × Yr Built is year_built 1ms
     × Days on Market is days_listed 0ms
     × ARV is arv_estimate 0ms
     × a renamed file reads the same as ours 3ms
     × unknown and missing columns are listed 1ms
     × an empty last column 2ms
     × '' 1ms
     × '﻿ 
     × a price with a comma and no quotes would shift every column after it 0ms
     × a quote that never closes would swallow the rows after it 0ms
     × 12 Stephens is shown as 12 Stephens 1ms
     × 500 W Sterling is shown as 500 W Sterling 0ms
     × 12 Unity is show
[... 651 more characters left out]
```


**Ran a command:** Add headings, safer reading and cleaning fixes, then run all checks

```
cd "~/project/wt-rules" && python3 - <<'E'
p='lib/rules/read-csv.ts'; s=open(p).read()
a=s.index("const headingKey"); b=s.index("/** Turns an original row")
s=s[:a]+'''/** Other names people use for our fields. Words with two meanings, such as "size" or "date", are left out on purpose. */
const NICKNAMES: Partial<Record<Field, string[]>> = {
  address: ["street_address", "property_address", "full_address", "site_address", "street"],
  city: ["city_name", "property_city"],
  state: ["state_code", "property_state"],
  zip: ["zip_code", "zipcode", "postal_code", "postcode", "property_zip"],
  property_type: ["home_type", "type_of_property", "prop_type"],
  beds: ["bedrooms", "bedroom", "bed", "br", "bd", "num_beds", "bed_count"],
  baths: ["bathrooms", "bathroom", "bath", "ba", "num_baths", "bath_count"],
  sqft: ["square_feet", "square_footage", "sq_ft", "living_area", "living_area_sqft", "living_sqft", "building_sqft"],
  year_built: ["yr_built", "built", "construction_year"],
  lot_sqft: ["lot_sq_ft", "lot_size_sqft", "lot_square_feet"],
  list_price: ["price", "asking_price", "listing_price", "listed_price", "ask_price"],
  arv_estimate: ["arv", "after_repair_value", "estimated_arv"],
  repair_estimate: ["repairs", "repair_cost", "estimated_repairs", "rehab_cost", "rehab_estimate"],
  rent_estimate_monthly: ["rent", "monthly_rent", "rent_estimate", "estimated_rent"],
  days_listed: ["days_on_market", "dom"],
  status: ["listing_status"],
  source: ["data_source", "lead_sourc
[... 7,165 more characters left out]
```


Result:

```
M lib/rules/clean.ts
 M lib/rules/read-csv.ts
?? tests/awkward-files.test.ts
      Tests  229 passed (229)
```


**Ran a command:** Fix table lookups and generate the made-up week 2 file

```
cd "~/project/wt-rules" && python3 - <<'E'
p='lib/rules/clean.ts'; s=open(p).read()
def rep(a,b):
    global s
    assert a in s, a
    s=s.replace(a,b)
rep('''// ---------- Address (rule 1) ----------
''','''/** Looks a word up in one of the tables below. Plain `table[word]` would find built-in names such as "constructor". */
const lookUp = (table: Record<string, string>, word: string) => (Object.hasOwn(table, word) ? table[word] : undefined);

// ---------- Address (rule 1) ----------
''')
rep('''(next in ENDINGS || Object.values(ENDINGS).includes(next))''','''(lookUp(ENDINGS, next) || Object.values(ENDINGS).includes(next))''')
rep('''(ENDINGS[word] ?? DIRECTIONS[word] ?? word)''','''(lookUp(ENDINGS, word) ?? lookUp(DIRECTIONS, word) ?? word)''')
rep('''(STATE_NAMES[text.toLowerCase()] ?? null)''','''(lookUp(STATE_NAMES, text.toLowerCase()) ?? null)''')
rep('''CITY_WORDS[word] ?? word''','''lookUp(CITY_WORDS, word) ?? word''')
open(p,'w').write(s)
p='tests/awkward-files.test.ts'; s=open(p).read()
rep('''describe("odd cities", () => {
''','''test("words that JavaScript uses itself are only words", () => {
  expect(addressLabel("12 Old Constructor Rd")).toBe("12 Old Constructor Rd");
  expect(cleanState("constructor")).toBeNull();
  expect(cleanCity("Constructor")).toBe("constructor");
});

describe("odd cities", () => {
''')
rep("cleanNumber, cleanZip,","cleanNumber, cleanState, cleanZip,")
open(p,'w').write(s)
E
S=~/scratch/rules; mkdir -p $S
cat > $S/week2.mjs <<'E'
import
[... 4,221 more characters left out]
```


Result:

```
record_id,id,address,city,state,zip,property_type,beds,baths,sqft,year_built,lot_sqft,list_price,arv_estimate,repair_estimate,rent_estimate_monthly,days_listed,status,source,listed_date
R2001,P019,5718 Elm Blvd,Fort Worth,TX,76191,Single Family,3,2,1322,1968,12280,415000,520000,70000,3670,65,Active,LEGACY,2026-12-29
R2002,P005,626 Ash Dr,Houston,TX,77061,Single Family,3,2,1955,1983,5084,373000,490000,64000,3500,28,Active,county_records,12/29/2026
R2003,P004,2765 Walnut Dr,Dallas,TX,,Single Family,4,1.5,2035,1965,5169,147000,259000,21000,2630,78,Active,Partner Feed,2026/12/30
R2004,P029,923 Birch Ave,HOUSTON,TX,77025,Duplex,4,3,872,1968,6184,194000,357000,42000,3070,60,New,manual entry,2026-12-28
R2005,P007,6353 Hickory Ln,Ft Worth,TX,76177,Single Family,5,1,1299,1974,13064,"$279,000.0",461000,37000,2910,2,Active,agent spreadsheet,29-12-2026
R2006,P030,4347 Ash Ave,Indianapolis,IN,46291,S
[... 4,245 more characters left out]
```


**Ran a command:** Pin the week 2 file with tests

```
cd "~/project/wt-rules" && python3 - <<'E'
p='tests/later-files.test.ts'; s=open(p).read()
s=s.replace('import { describe, expect, test } from "vitest";','import { readFileSync } from "node:fs";\nimport { describe, expect, test } from "vitest";',1)
s=s.replace('import type { Decision, Field, House, Stats } from','import { applyMatches, readCsv } from "@/lib/rules/read-csv";\nimport type { Decision, Field, House, ImportInput, Stats } from',1)
s+='''
describe("the week 2 sample file", () => {
  const load = (name: string): ImportInput => {
    const result = readCsv(readFileSync(`public/samples/${name}.csv`, "utf8"));
    if (!result.ok) throw new Error(result.message);
    const rows = result.rows.map((row, i) => ({ id: `${name}:${i + 1}`, rowNumber: i + 1, values: applyMatches(row, result.matches) }));
    return { id: name, fileName: `${name}.csv`, rows };
  };
  const [first, second] = [load("messy-properties"), load("week-2")];
  const before = buildHouses([first], []);
  const after = buildHouses([first, second], []);
  const at = (address: string, houses = after.houses) => houses.find((h) => h.address === address)!;

  test("three new houses, one new question and no notices yet", () => {
    expect(second.rows).toHaveLength(36);
    expect(describeEffect(before.houses, after.houses)).toMatchObject({ newHouses: 3, newQuestions: 1, notices: [] });
    expect(after.houses).toHaveLength(123);
    expect(after.rejectedRows).toEqual([]);
  });
  test("two small price changes g
[... 2,405 more characters left out]
```


Result:

```
Tests  236 passed (236)
```


**Claude, 4:01 PM:**

Now a throwaway fuzz: old code against new code on single files, plus safety checks over several files.


**Ran a command:** Fuzz the new rules against the old ones and check safety promises

```
cd "~/project/wt-rules" && git add -A && git commit -qm wip-check && mkdir -p lib/zz-old && for f in build-houses clean types; do git show 86464d5:lib/rules/$f.ts > lib/zz-old/$f.ts; done
cat > tests/zz-fuzz.test.ts <<'E'
import { test, expect } from "vitest";
import { buildHouses as now } from "@/lib/rules/build-houses";
import { buildHouses as old } from "@/lib/zz-old/build-houses";
import { file } from "./helpers";
let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const mk = () => ({
  address: pick(["1 Oak St", "1 OAK STREET", "2 Elm Ave", "3 N Pine Rd", "", "2 Elm Avenue"]), city: pick(["Dallas", "dallas ", "Dalas", "Austin", "Justin", "Xustin"]),
  zip: pick(["75201", "75202", "", "7520", "30301", "75201-1234"]), beds: pick(["3", "4", "", "3"]), baths: pick(["2", "", "1.5"]),
  sqft: pick(["1500", "1,500 sqft", "120", "", "1600"]), list_price: pick(["200000", "$200,000.0", "190000", "12", "", "290000", "310000", "150000", "200k"]),
  arv_estimate: pick(["300000", "", "195000", "300000"]), listed_date: pick(["2026-05-01", "2026-06-01", "", "25/5/2026", "3/4/2026", "2026-07-01"]), status: pick(["Active", "New", ""]),
});
const many = (n: number) => Array.from({ length: n }, mk);
test("single file: same as the first version", () => {
  for (let i = 0; i < 3000; i++) {
    const f = file(many(1 + Math.floor(rnd() * 8)));
    const a = old([f], []), b = now([f], []);
    const
[... 3,078 more characters left out]
```


Result:

```
RUN  v5.1.2 ~/project/wt-rules

 ❯ tests/zz-fuzz.test.ts (3 tests | 1 failed) 15895ms
   × several files 13571ms

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/zz-fuzz.test.ts > several files
TestTimeoutError: Test timed out in 5000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ tests/zz-fuzz.test.ts:25:1
     23|   }
     24| });
     25| test("several files", () => {
       | ^
     26|   for (let i = 0; i < 4000; i++) {
     27|     const fs = [0, 1, 2, 3].map((n) => file(many(1 + Math.floor(rnd() …

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 2 passed (3)
   Start at  16:01:38
   Duration  16.21s (tests 99%, transform 1%)
```


**Ran a command:** Rerun the fuzz with a longer time limit and two seeds

```
cd "~/project/wt-rules" && for seed in 7 99; do sed -i '' "s/let s = [0-9]*/let s = $seed/" tests/zz-fuzz.test.ts; npx vitest run --testTimeout 90000 tests/zz-fuzz.test.ts 2>&1 | grep -vE "^$" | head -40; done
```


Result:

```
RUN  v5.1.2 ~/project/wt-rules
 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  16:01:58
   Duration  13.15s (tests 100%)
 RUN  v5.1.2 ~/project/wt-rules
 ❯ tests/zz-fuzz.test.ts (3 tests | 1 failed) 2067ms
   × several files 105ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/zz-fuzz.test.ts > several files
AssertionError: expected true to be false // Object.is equality
- Expected
+ Received
- false
+ true
 ❯ tests/zz-fuzz.test.ts:48:206
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
 Test Files  1 failed (1)
      Tests  1 failed | 2 passed (3)
   Start at  16:02:12
   Duration  2.27s (tests 96%, transform 2%, import 2%)
```


**Ran a command:** Print the failing fuzz case

```
cd "~/project/wt-rules" && sed -i '' 's/d.field !== "city")) expect/d.field !== "city")) if (h.questions.some((q) => q.field === d.field)) { console.log(JSON.stringify([h.key, h.rowIds, h.questions, ds.filter((x) => x.field === "city" || x.houseKey === h.key)], null, 1)); expect/; s/\.toBe(false);$/&/' tests/zz-fuzz.test.ts && python3 - <<'E'
p='tests/zz-fuzz.test.ts'; s=open(p).read()
s=s.replace("expect(h.questions.some((q) => q.field === d.field)).toBe(false);\n","expect(h.questions.some((q) => q.field === d.field)).toBe(false); }\n")
open(p,'w').write(s)
E
npx vitest run --testTimeout 90000 tests/zz-fuzz.test.ts -t several 2>&1 | head -130
```


Result:

```
RUN  v5.1.2 ~/project/wt-rules

stdout | tests/zz-fuzz.test.ts > several files
[
 "2 elm ave|justin|TX",
 [
  "f0:3",
  "f1:3"
 ],
 [
  {
   "houseKey": "2 elm ave|justin|TX",
   "field": "list_price",
   "reason": "later_change",
   "why": "A later file says $310,000. M already decided this price.",
   "options": [
    {
     "value": "150000",
     "rowIds": [
      "f0:3"
     ],
     "sources": [
      "Partner Feed"
     ],
     "warnings": [
      "The same row has a hard-to-believe ZIP: 30301"
     ]
    },
    {
     "value": "310000",
     "rowIds": [
      "f1:3"
     ],
     "sources": [
      "Partner Feed"
     ],
     "warnings": []
    }
   ],
   "holds": false,
   "current": "150000",
   "rowIds": [
    "f0:3",
    "f1:3"
   ]
  }
 ],
 [
  {
   "id": "d0",
   "houseKey": "2 elm ave|justin|TX",
   "field": "list_price",
   "action": "approve",
   "value": "150000",
   "row
[... 977 more characters left out]
```


**Ran a command:** Pin the city bug the fuzz found, fix it, and rerun

```
cd "~/project/wt-rules" && python3 - <<'E'
def edit(p,pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,a
        s=s.replace(a,b)
    open(p,'w').write(s)
edit('tests/later-files.test.ts',[('''  test("counts for later files too", () => {''','''  test("does not touch a typo that an earlier file already fixed", () => {
    const fixed = [{ city: "Justin", address: "1 A St" }, { city: "Xustin", address: "2 A St" }];
    const unclear = [{ city: "Austin", address: "3 A St" }, { city: "Xustin", address: "2 A St" }];
    const pick = decide({ houseKey: key, field: "city", value: "Austin", rowIds: ["import-2:2"] });
    const cities = build([fixed, unclear], [pick]).houses.filter((h) => h.address === "2 A St").map((h) => [h.city, h.rowIds]);
    expect(cities).toEqual([["Justin", ["import-1:2"]], ["Austin", ["import-2:2"]]]);
  });
  test("stays after another file is undone", () => {
    const pick = decide({ houseKey: key, field: "city", value: "Justin", rowIds: ["import-1:2"] });
    const { houses } = build([[{ city: "Austin", address: "3 A St" }, { city: "Xustin", address: "2 A St" }]], [pick]);
    expect(find(houses).city).toBe("Justin");
  });
  test("counts for later files too", () => {''')])
E
npx vitest run tests/later-files.test.ts 2>&1 | grep -E "^ +×|Tests"
python3 - <<'E'
def edit(p,pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,a
        s=s.replace(a,b)
    open(p,'w').write(s)
edit('lib/rules/clean-row.ts',[
('''  //
[... 1,731 more characters left out]
```


Result:

```
× does not touch a typo that an earlier file already fixed 7ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
      Tests  1 failed | 68 passed (69)
      Tests  3 passed (3)
      Tests  3 passed (3)
      Tests  3 passed (3)
      Tests  3 passed (3)
      Tests  241 passed (241)
```


**Ran a command:** Fix quote row numbers, fuzz the reader, remove throwaway tests and run all checks

```
cd "~/project/wt-rules" && python3 - <<'E'
def edit(p,pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,a
        s=s.replace(a,b)
    open(p,'w').write(s)
edit('tests/awkward-files.test.ts',[('200000,1500`)).toContain("quote");','200000,1500`)).toMatch(/^Row 1 has a quote/);\n    expect(message(`"address,city\\n1 Oak St,Dallas`)).toMatch(/^The heading line has a quote/);')])
edit('lib/rules/read-csv.ts',[('''  if (badQuote) return stop(`Row ${(badQuote.row ?? 0) + 1} has a quote mark that is not closed properly. Please fix it and try again.`);
''','''  if (badQuote) {
    // Here Papa Parse counts the heading line as row 0.
    return stop(`${badQuote.row ? `Row ${badQuote.row}` : "The heading line"} has a quote mark that is not closed properly. Please fix it and try again.`);
  }
''')])
edit('tests/later-files.test.ts',[('''  test("counts for later files too", () => {''','''  test("asks again when it joins a house whose price that person had not seen", () => {
    const joined: Row[] = [{ city: "Austin", address: "2 A St" }, { city: "Justin", address: "3 A St" }, { city: "Xustin", address: "2 A St", list_price: "210000" }];
    const price = decide({ houseKey: key, value: "210000", rowIds: ["import-1:3"], at: "2026-01-01T00:00:00Z" });
    const house = find(build([joined], [price, city]).houses);
    expect(house.values.list_price).toBe(210000);
    expect(house.questions[0]).toMatchObject({ field: "list_price", current: "210000", holds: false });
[... 1,697 more characters left out]
```


**Ran a command:** Review the reader and confirm approved tests are unchanged

```
cd "~/project/wt-rules" && cat lib/rules/read-csv.ts | sed -n 28,125p; git diff origin/main -- tests/rules.test.ts tests/sample-file.test.ts lib/rules/types.ts | wc -l; git fetch -q origin; git log --oneline origin/main -3; git branch -r; git log --oneline -4
```


Result:

```
Tests  1 passed (1)
      Tests  1 passed | 2 skipped (3)
      Tests  239 passed (239)
 M lib/rules/build-houses.ts
 M lib/rules/clean-row.ts
 M lib/rules/read-csv.ts
 M tests/awkward-files.test.ts
 M tests/later-files.test.ts
     129 lib/rules/build-houses.ts
      25 lib/rules/check-decision.ts
     132 lib/rules/clean-row.ts
     216 lib/rules/clean.ts
      29 lib/rules/compare.ts
      39 lib/rules/export-csv.ts
      21 lib/rules/labels.ts
     325 lib/rules/one-house.ts
     102 lib/rules/read-csv.ts
     155 lib/rules/types.ts
    1173 total
 lib/rules/build-houses.ts   | 381 ++++++++------------------------------------
 lib/rules/clean-row.ts      | 132 +++++++++++++++
 lib/rules/clean.ts          |  57 ++++---
 lib/rules/compare.ts        |  29 ++++
 lib/rules/labels.ts         |  21 +++
 lib/rules/one-house.ts      | 325 +++++++++++++++++++++++++++++++++++++
 lib/rules/read-
[... 261 more characters left out]
```


Result:

```
state: ["state_code", "property_state"],
  zip: ["zip_code", "zipcode", "postal_code", "postcode", "property_zip"],
  property_type: ["home_type", "type_of_property", "prop_type"],
  beds: ["bedrooms", "bedroom", "bed", "br", "bd", "num_beds", "bed_count"],
  baths: ["bathrooms", "bathroom", "bath", "ba", "num_baths", "bath_count"],
  sqft: ["square_feet", "square_footage", "sq_ft", "living_area", "living_area_sqft", "living_sqft", "building_sqft"],
  year_built: ["yr_built", "built", "construction_year"],
  lot_sqft: ["lot_sq_ft", "lot_size_sqft", "lot_square_feet"],
  list_price: ["price", "asking_price", "listing_price", "listed_price", "ask_price"],
  arv_estimate: ["arv", "after_repair_value", "estimated_arv"],
  repair_estimate: ["repairs", "repair_cost", "estimated_repairs", "rehab_cost", "rehab_estimate"],
  rent_estimate_monthly: ["rent", "monthly_rent", "rent_estimate", "estima
[... 4,229 more characters left out]
```


**Ran a command:** Commit, run final checks, push and open the pull request

```
cd "~/project/wt-rules" && T="Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" && git reset -q --soft f768741 && git reset -q && 
git add lib/rules/clean.ts lib/rules/read-csv.ts tests/awkward-files.test.ts && git commit -qm "Understand renamed headings, stop broken files with a clear message, and fix odd addresses, cities and dates

$T" &&
git add lib/rules tests/later-files.test.ts public/samples/week-2.csv && git commit -qm "Add the week 2 sample file, and keep a person's city choice from changing earlier files

$T" && git status --short && npx vitest run 2>&1 | grep -E "×|Tests" && npx tsc --noEmit && npx eslint . && git push -qu origin block-2-rules 2>&1 | tail -3 && gh pr create --base main --head block-2-rules --title "Block 2: rules for later files and headings" --body "Files are now read one at a time, in the order they were accepted, instead of all together.

- Small, newer price changes go through alone. Other price, size or ZIP changes ask a person, and the old value stays in use until they answer.
- A price someone already turned down does not come back. The house shows a notice.
- A later file can fill gaps. Its junk values are ignored and logged.
- \`compare.ts\` says what a file would change, and how each source did against its last file.
- Common heading nicknames are matched. Broken files get a clear message.
- \`public/samples/week-2.csv\` is a made-up second file. Tests pin what it shows.
- \`build-houses.ts\` is split: \`clean-row.ts\` cleans one
[... 196 more characters left out]
```


Result:

```
This is not a judgement against Bash. Repeat the identical Bash call once now; it will be reviewed with the repository it runs in. (The server-side auto mode classifier was not told about that repository, so that review does not count.)
```


**Ran a command:** Commit, run final checks, push and open the pull request

```
cd "~/project/wt-rules" && T="Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" && git reset -q --soft f768741 && git reset -q && 
git add lib/rules/clean.ts lib/rules/read-csv.ts tests/awkward-files.test.ts && git commit -qm "Understand renamed headings, stop broken files with a clear message, and fix odd addresses, cities and dates

$T" &&
git add lib/rules tests/later-files.test.ts public/samples/week-2.csv && git commit -qm "Add the week 2 sample file, and keep a person's city choice from changing earlier files

$T" && git status --short && npx vitest run 2>&1 | grep -E "×|Tests" && npx tsc --noEmit && npx eslint . && git push -qu origin block-2-rules 2>&1 | tail -3 && gh pr create --base main --head block-2-rules --title "Block 2: rules for later files and headings" --body "Files are now read one at a time, in the order they were accepted, instead of all together.

- Small, newer price changes go through alone. Other price, size or ZIP changes ask a person, and the old value stays in use until they answer.
- A price someone already turned down does not come back. The house shows a notice.
- A later file can fill gaps. Its junk values are ignored and logged.
- \`compare.ts\` says what a file would change, and how each source did against its last file.
- Common heading nicknames are matched. Broken files get a clear message.
- \`public/samples/week-2.csv\` is a made-up second file. Tests pin what it shows.
- \`build-houses.ts\` is split: \`clean-row.ts\` cleans one
[... 196 more characters left out]
```


Result:

```
Tests  239 passed (239)
remote: Create a pull request for 'block-2-rules' on GitHub by visiting:        
remote:      https://github.com/moaizattiq/clean-title/pull/new/block-2-rules        
remote: 
https://github.com/moaizattiq/clean-title/pull/3
2543e8a Add the week 2 sample file, and keep a person's city choice from changing earlier files
adc7c4f Understand renamed headings, stop broken files with a clear message, and fix odd addresses, cities and dates
f768741 Read later files in order: small price changes, questions, notices and gaps (rules 13 to 16)
86464d5 Merge pull request #2 from moaizattiq/block-2-contract
```


**Used a tool:** SubagentHandback

```
{"message": "PR: https://github.com/moaizattiq/clean-title/pull/3 (not merged; I did not check its CI run). Locally, 239 tests, tsc and eslint pass. Approved tests are unchanged.\n\n**Built**\n- Rules 13-16. `build-houses.ts` loops over files, `clean-row.ts` cleans a row, `one-house.ts` holds one house's rules.\n- `compare.ts`, heading nicknames, awkward-file handling.\n- `week-2.csv`: 36 rows, 3 new houses, 2 small price changes, 1 big jump, 4 ZIPs filled. Legacy 21/39 → 1/8 problem rows, Partner Feed 10/31 → 5/8.\n\n**Old bugs** (found by reading the code and probing Papa Parse, then pinned with tests)\n- An unclosed quote swallowed the rows after it. An unquoted `$144,000` shifted columns
[... 2,049 more characters left out]
```


Result:

```
{"success":true,"message":"Report delivered to your caller."}
```
