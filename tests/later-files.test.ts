import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { buildHouses } from "@/lib/rules/build-houses";
import { describeEffect, sourceTrends } from "@/lib/rules/compare";
import { applyMatches, readCsv } from "@/lib/rules/read-csv";
import type { Decision, Field, House, ImportInput, Stats } from "@/lib/rules/types";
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
    ["exactly 20% down", "160000", 160000],
    ["just over 20% down", "159999", 200000],
    ["exactly 20% up", "240000", 240000],
    ["just over 20% up", "240001", 200000],
  ])("%s", (_, list_price, expected) => {
    const house = only([[{}], [newer({ list_price })]]);
    expect(house.values.list_price).toBe(expected);
    expect(house.status).toBe("ready");
    expect(house.questions).toHaveLength(expected === 200000 ? 1 : 0);
  });
  test("it is in the history", () => {
    expect(only([[{}], [newer({ list_price: "190000" })]]).changes).toContainEqual(
      expect.objectContaining({ field: "list_price", from: "200000", to: "190000", rule: "later_price", rowId: "import-2:1" }),
    );
  });
  test.each([["older", "2026-04-01"], ["the same day", "2026-05-01"], ["missing", ""]])(
    "a listing date that is %s asks", (_, listed_date) => {
      const house = only([[{}], [{ list_price: "190000", listed_date }]]);
      expect(house.values.list_price).toBe(200000);
      expect(house.questions[0]).toMatchObject({ reason: "later_change", holds: false });
    });
  test("two small drops that add up to more than 20% ask", () => {
    const house = only([[{}], [newer({ list_price: "170000" })], [{ list_price: "150000", listed_date: "2026-07-01" }]]);
    expect(house.values.list_price).toBe(170000);
    expect(house.questions[0]).toMatchObject({ reason: "later_change", current: "170000" });
  });
  test("the date to beat is the newest one that gave the trusted price", () => {
    const house = only([[{}], [{ listed_date: "2026-07-01" }], [{ list_price: "190000", listed_date: "2026-06-01" }]]);
    expect(house.values.list_price).toBe(200000);
    expect(house.questions).toHaveLength(1);
  });
  test("a file that disagrees with itself asks", () => {
    const house = only([[{}], [newer({ list_price: "190000" }), newer({ list_price: "195000" })]]);
    expect(house.values.list_price).toBe(200000);
    expect(house.questions[0].options.map((o) => o.value)).toEqual(["200000", "190000", "195000"]);
  });
});

describe("rule 14: other changes ask, and the old value stays in use", () => {
  test("a big price jump", () => {
    const house = only([[{}], [newer({ list_price: "290000", source: "LEGACY", sqft: "45000" })]]);
    expect(house).toMatchObject({ status: "ready", values: { list_price: 200000, sqft: 1500 } });
    expect(house.flags).toContain("Change pending");
    expect(house.questions).toHaveLength(1);
    expect(house.questions[0]).toMatchObject({
      field: "list_price", reason: "later_change", holds: false, current: "200000", rowIds: ["import-1:1", "import-2:1"],
    });
    const [trusted, fresh] = house.questions[0].options;
    expect(trusted).toMatchObject({ value: "200000", sources: ["Partner Feed"], rowIds: ["import-1:1"] });
    expect(fresh).toMatchObject({ value: "290000", sources: ["Legacy"], rowIds: ["import-2:1"] });
    expect(fresh.warnings.join()).toContain("45,000");
  });
  test.each([["sqft", "1600", 1500], ["zip", "75202", "75201"]] as const)("a different %s", (field, value, kept) => {
    const house = only([[{}], [newer({ [field]: value })]]);
    expect(house.values[field]).toBe(kept);
    expect(house.status).toBe("ready");
    expect(house.questions[0]).toMatchObject({ field, reason: "later_change", current: String(kept) });
  });
  test("a price a person picked never changes without asking", () => {
    const decision = decide({});
    const house = only([twoPrices, [newer({ list_price: "345000", arv_estimate: "" })]], [decision]);
    expect(house.values.list_price).toBe(341000);
    expect(house.questions[0]).toMatchObject({ reason: "later_change", current: "341000" });
    expect(house.questions[0].why).toContain("Maria");
  });
  test("while a question is open, the old price stays even if a small change arrives", () => {
    const house = only([[{}], [newer({ list_price: "290000" })], [{ list_price: "195000", listed_date: "2026-07-01" }]]);
    expect(house.values.list_price).toBe(200000);
    expect(house.questions[0].options.map((o) => o.value)).toEqual(["200000", "290000", "195000"]);
  });
  test("a new price above the ARV asks", () => {
    const house = only([[{ arv_estimate: "210000" }], [newer({ list_price: "220000", arv_estimate: "" })]]);
    expect(house.values.list_price).toBe(200000);
    expect(house.questions[0]).toMatchObject({ reason: "later_change" });
    expect(house.questions[0].why).toContain("ARV of $210,000");
  });
  test("a house that was waiting stays waiting, and the new value joins its question", () => {
    const house = only([twoPrices, [newer({ list_price: "330000", arv_estimate: "" })]]);
    expect(house.status).toBe("waiting");
    expect(house.questions[0]).toMatchObject({ reason: "disagree", holds: true, current: null });
    expect(house.questions[0].options.map((o) => o.value)).toEqual(["322000", "330000", "341000"]);
  });
  test("choosing the new value uses it and closes the question", () => {
    const yes = decide({ value: "290000", rowIds: ["import-1:1", "import-2:1"] });
    const house = only([[{}], [newer({ list_price: "290000" })]], [yes]);
    expect(house).toMatchObject({ status: "ready", questions: [], values: { list_price: 290000 } });
    expect(house.flags).not.toContain("Change pending");
    expect(house.changes).toContainEqual(expect.objectContaining({ from: "200000", to: "290000", by: "Maria" }));
  });
});

describe("rule 15: a turned-down price does not come back", () => {
  const again = newer({ list_price: "322000", arv_estimate: "" });
  test("the pick stays, nothing is asked, and there is a notice", () => {
    const house = only([twoPrices, [again]], [decide({})]);
    expect(house).toMatchObject({ status: "ready", questions: [], values: { list_price: 341000 } });
    expect(house.notices).toEqual(["A new file says $322,000 again. We kept Maria's $341,000."]);
  });
  test("two more files with the same price give one notice", () => {
    expect(only([twoPrices, [again], [again]], [decide({})]).notices).toHaveLength(1);
  });
  test("keeping the old value on a later change works the same way", () => {
    const keep = decide({ value: "200000", rowIds: ["import-1:1", "import-2:1"], by: "Omar" });
    const jump = newer({ list_price: "290000" });
    const house = only([[{}], [jump], [jump]], [keep]);
    expect(house).toMatchObject({ questions: [], values: { list_price: 200000 } });
    expect(house.notices).toEqual(["A new file says $290,000 again. We kept Omar's $200,000."]);
  });
  test("a turned-down size gets a notice too", () => {
    const keep = decide({ field: "sqft", value: "1500", rowIds: ["import-1:1", "import-2:1"] });
    const house = only([[{}], [newer({ sqft: "1600" })], [newer({ sqft: "1600" })]], [keep]);
    expect(house.notices).toEqual(["A new file says 1,600 sq ft again. We kept Maria's 1,500 sq ft."]);
  });
  test("a price nobody has turned down still asks", () => {
    const house = only([twoPrices, [again, newer({ list_price: "350000", arv_estimate: "" })]], [decide({})]);
    expect(house.notices).toHaveLength(1);
    expect(house.questions[0].options.map((o) => o.value)).toEqual(["341000", "350000"]);
  });
  test("changing the decision clears the old notice", () => {
    const later = decide({ value: "322000", rowIds: ["import-1:1", "import-1:2", "import-2:1"] });
    const house = only([twoPrices, [again]], [decide({}), later]);
    expect(house).toMatchObject({ notices: [], values: { list_price: 322000 } });
  });
});

describe("rule 16: filling gaps and small differences", () => {
  test.each([["list_price", "210000", 210000], ["sqft", "1400", 1400], ["zip", "75202", "75202"], ["beds", "4", 4], ["baths", "1.5", 1.5],
    ["year_built", "1980", 1980], ["status", "Pending", "Pending"]] as const)("a missing %s is filled and logged", (field, value, expected) => {
    const house = only([[{ [field]: "" }], [newer({ [field]: value })]]);
    expect(house).toMatchObject({ status: "ready", questions: [], flags: [], values: { [field]: expected } });
    expect(house.changes).toContainEqual(expect.objectContaining({ field, from: null, to: value, rule: "fill" }));
  });
  test("a price that was not believable is a gap too", () => {
    expect(only([[{ list_price: "12" }], [newer({})]])).toMatchObject({ status: "ready", values: { list_price: 200000 } });
  });
  test("a price that fills a gap must still pass the ARV check", () => {
    const house = only([[{ list_price: "" }], [newer({ list_price: "310000" })]]);
    expect(house).toMatchObject({ status: "waiting", questions: [{ reason: "above_arv", holds: true }] });
  });
  test.each([["beds", "4", 3], ["baths", "3", 2], ["year_built", "1980", 1990], ["lot_sqft", "7000", 6000], ["arv_estimate", "310000", 300000],
    ["rent_estimate_monthly", "1900", 1800]] as const)("a different %s is logged and the saved one stays", (field, value, kept) => {
    const house = only([[{}], [newer({ [field]: value }), newer({ [field]: value })]]);
    expect(house.values[field]).toBe(kept);
    expect(house.questions).toEqual([]);
    expect(house.changes).toContainEqual(expect.objectContaining({ field, from: value, to: String(kept), rowId: "import-2:1" }));
  });
  test("listing details follow the newest listing date", () => {
    const newest = only([[{}], [newer({ status: "Pending", days_listed: "1" })]]);
    expect(newest.values).toMatchObject({ listed_date: "2026-06-01", status: "Pending", days_listed: 1 });
    expect(newest.changes).toContainEqual(expect.objectContaining({ field: "status", from: "Active", to: "Pending", rule: "newest_row" }));
    const older = only([[{}], [{ status: "Pending", days_listed: "1", listed_date: "2026-04-01" }]]);
    expect(older.values).toMatchObject({ listed_date: "2026-05-01", status: "Active", days_listed: 5 });
  });
  test.each([["list_price", "9999999", "200000"], ["sqft", "45000", "1500"], ["zip", "30301", "75201"]] as const)(
    "junk %s in a later file is ignored and logged", (field, junk, kept) => {
      const house = only([[{}], [newer({ [field]: junk })]]);
      expect(house).toMatchObject({ status: "ready", questions: [] });
      expect(String(house.values[field])).toBe(kept);
      expect(house.changes).toContainEqual(expect.objectContaining({ field, from: junk, to: kept, rowId: "import-2:1" }));
    });
  test("a later file never makes a ready house wait", () => {
    const house = only([[{ zip: "" }], [newer({ zip: "30301" })]]);
    expect(house).toMatchObject({ status: "ready", values: { zip: null }, questions: [{ reason: "wrong_state", holds: false }] });
    expect(house.flags).toEqual(["ZIP missing", "Change pending"]);
  });
  test("an ARV that arrives later and is below the price asks without holding the house", () => {
    const lists = [[{ arv_estimate: "" }], [newer({ arv_estimate: "150000" })]];
    const house = only(lists);
    expect(house).toMatchObject({ status: "ready", values: { list_price: 200000, arv_estimate: 150000 } });
    expect(house.questions).toEqual([expect.objectContaining({ field: "list_price", reason: "above_arv", holds: false, current: "200000" })]);
    const keep = decide({ value: "200000", rowIds: ["import-1:1", "import-2:1"] });
    expect(only(lists, [keep]).questions).toEqual([]);
  });
});

describe("files stay separate", () => {
  test("a later file cannot change how an earlier city was read", () => {
    const { houses } = build([
      [{ city: "Austin" }, { city: "Xustin", address: "2 A St" }],
      [{ city: "Justin", address: "3 A St" }],
    ]);
    expect(houses.map((h) => [h.city, h.status])).toEqual([["Austin", "ready"], ["Austin", "ready"], ["Justin", "ready"]]);
  });
  test("a later file learns cities from the houses saved before it", () => {
    const { houses } = build([[{ city: "Austin" }, { city: "Justin", address: "3 A St" }], [{ city: "Xustin", address: "2 A St" }]]);
    expect(houses[2].questions[0]).toMatchObject({ field: "city", reason: "unclear_city" });
  });
  test("each file learns its own date style", () => {
    const { houses } = build([[{ listed_date: "3/4/2026" }, { listed_date: "5/25/2026", address: "2 A St" }],
      [{ listed_date: "3/4/2026", address: "3 A St" }, { listed_date: "25/5/2026", address: "4 A St" }]]);
    expect(houses.map((h) => h.values.listed_date)).toEqual(["2026-03-04", "2026-05-25", "2026-04-03", "2026-05-25"]);
  });
  test("one file is scored the same way as before, and totals cover the whole list", () => {
    const lists = [twoPrices, [newer({ list_price: "330000", arv_estimate: "" }), { address: "2 A St" }]];
    expect(build([lists[1]]).stats).toMatchObject({ rows: 2, houses: 2, ready: 2, waiting: 0 });
    expect(build(lists, [decide({})]).stats).toMatchObject({ rows: 4, houses: 2, ready: 1, waiting: 1 });
  });
  test("the same input gives the same output", () => {
    const lists = [twoPrices, [newer({ list_price: "330000" })]];
    expect(build(lists, [])).toEqual(build(lists, []));
  });
});

describe("rejected houses and undone files", () => {
  const reject = decide({ field: "house", action: "reject", value: null, rowIds: ["import-1:1"] });
  test("a rejected house stays rejected when a later file sends it again", () => {
    const house = only([[{}], [newer({ list_price: "290000" })]], [reject]);
    expect(house).toMatchObject({ status: "rejected", questions: [] });
    expect(house.flags).not.toContain("Change pending");
  });
  test("a person can bring it back, and both choices are in the history", () => {
    const restore = decide({ field: "house", action: "approve", value: null, rowIds: ["import-1:1"], by: "Omar" });
    const house = only([[{}]], [reject, restore]);
    expect(house.status).toBe("ready");
    expect(house.changes.filter((c) => c.field === "house").map((c) => [c.by, c.to])).toEqual([["Maria", "rejected"], ["Omar", "brought back"]]);
  });
  test("a decision made with an undone file on screen no longer counts", () => {
    const yes = decide({ value: "290000", rowIds: ["import-1:1", "import-2:1"] });
    expect(only([[{}]], [yes]).values.list_price).toBe(200000);
  });
  test("every decision is in the history, not only the last one", () => {
    const house = only([twoPrices], [decide({}), decide({ value: "322000", by: "Omar" })]);
    expect(house.changes.filter((c) => c.rule === "person").map((c) => [c.by, c.from, c.to])).toEqual([
      ["Maria", null, "341000"], ["Omar", "341000", "322000"]]);
  });
});

describe("a person's city choice", () => {
  const rows: Row[] = [{ city: "Austin", address: "1 A St" }, { city: "Justin", address: "3 A St" }, { city: "Xustin", address: "2 A St", list_price: "12" }];
  const key = "2 a st|xustin|TX";
  const city = decide({ houseKey: key, field: "city", value: "Austin", rowIds: ["import-1:3"] });
  const find = (houses: House[]) => houses.find((h) => h.address === "2 A St")!;

  test("is in the history", () => {
    const house = find(build([rows], [city]).houses);
    expect(house.city).toBe("Austin");
    expect(house.changes).toContainEqual(expect.objectContaining({ field: "city", from: "Xustin", to: "Austin", rule: "person", by: "Maria" }));
  });
  test("keeps an answer about the price that was given before it", () => {
    const price = decide({ houseKey: key, value: "210000", rowIds: ["import-1:3"], at: "2026-01-01T00:00:00Z" });
    expect(find(build([rows], [price, city]).houses)).toMatchObject({ status: "ready", values: { list_price: 210000 } });
  });
  test("does not touch a typo that an earlier file already fixed", () => {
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
  test("asks again when it joins a house whose price that person had not seen", () => {
    const joined: Row[] = [{ city: "Austin", address: "2 A St" }, { city: "Justin", address: "3 A St" }, { city: "Xustin", address: "2 A St", list_price: "210000" }];
    const price = decide({ houseKey: key, value: "210000", rowIds: ["import-1:3"], at: "2026-01-01T00:00:00Z" });
    const house = find(build([joined], [price, city]).houses);
    expect(house.values.list_price).toBe(210000);
    expect(house.questions[0]).toMatchObject({ field: "list_price", current: "210000", holds: false });
    expect(house.questions[0].options.map((o) => o.value)).toEqual(["210000", "200000"]);
  });
  test("counts for later files too", () => {
    const later = [newer({ city: "xustin", address: "2 A St", list_price: "205000" })];
    const { houses } = build([rows, later], [city]);
    expect(houses).toHaveLength(3);
    expect(find(houses).values.list_price).toBe(205000);
  });
});

describe("what a file would change", () => {
  const before = build([[{}, { address: "2 A St" }, { address: "3 A St" }]]).houses;
  test("counts new houses, updates, questions and notices", () => {
    const after = build([[{}, { address: "2 A St" }, { address: "3 A St" }],
      [newer({ list_price: "290000", listed_date: "2026-05-01" }), newer({ address: "2 A St", list_price: "195000" }), { address: "3 A St" },
        { address: "9 New St", list_price: "" }]]).houses;
    expect(describeEffect(before, after)).toEqual({ newHouses: 1, updatedHouses: 1, nowWaiting: 1, answered: 0, newQuestions: 1, notices: [] });
    expect(describeEffect(after, after)).toEqual({ newHouses: 0, updatedHouses: 0, nowWaiting: 0, answered: 0, newQuestions: 0, notices: [] });
  });
  test("a notice says which house it is about", () => {
    const pick = [decide({})];
    const effect = describeEffect(only2([twoPrices], pick), only2([twoPrices, [newer({ list_price: "322000", arv_estimate: "" })]], pick));
    expect(effect.notices).toEqual(["10 Oak St, Dallas: A new file says $322,000 again. We kept Maria's $341,000."]);
  });
  const only2 = (lists: Row[][], decisions: Decision[]) => build(lists, decisions).houses;

  test("each source is compared with the last file that had it", () => {
    const stats = (...sources: Stats["sources"]) => ({ sources }) as Stats;
    const legacy = (rows: number, problemRows: number) => ({ source: "Legacy", rows, problemRows });
    const agent = { source: "Agent", rows: 5, problemRows: 1 };
    expect(sourceTrends(stats(legacy(10, 2), { ...agent, source: "New" }), [stats(legacy(9, 9)), stats(legacy(8, 4)), stats(agent)])).toEqual([
      { ...legacy(10, 2), previous: { rows: 8, problemRows: 4 } },
      { ...agent, source: "New", previous: null },
    ]);
  });
});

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
  test("two small price changes go through", () => {
    const changed = after.houses.flatMap((h) => h.changes.filter((c) => c.rule === "later_price").map((c) => [h.address, c.from, c.to]));
    expect(changed).toEqual([["6353 Hickory Ln", "287000", "279000"], ["5718 Elm Blvd", "428000", "415000"]]);
  });
  test("one big price jump asks, and the old price stays", () => {
    expect(at("5139 Elm St")).toMatchObject({
      status: "ready", values: { list_price: 321000 }, questions: [{ reason: "later_change", holds: false, current: "321000" }],
    });
    expect(after.houses.filter((h) => h.flags.includes("Change pending"))).toHaveLength(1);
  });
  test("$322,000 for 4347 Ash Ave comes back", () => {
    expect(at("4347 Ash Ave").status).toBe("waiting");
    const ash = at("4347 Ash Ave", before.houses);
    const pick = decide({ houseKey: ash.key, rowIds: ash.rowIds, value: "341000" });
    const effect = describeEffect(buildHouses([first], [pick]).houses, buildHouses([first, second], [pick]).houses);
    expect(effect.notices).toEqual(["4347 Ash Ave, Indianapolis: A new file says $322,000 again. We kept Maria's $341,000."]);
    expect(at("4347 Ash Ave", buildHouses([first, second], [pick]).houses)).toMatchObject({ status: "ready", questions: [], values: { list_price: 341000 } });
  });
  test("four missing ZIPs, a price and a size are filled", () => {
    const filled = (field: "zip" | "list_price" | "sqft") =>
      before.houses.filter((h) => h.values[field] === null && at(h.address).values[field] !== null).map((h) => [h.address, at(h.address).values[field]]);
    expect(filled("zip")).toEqual([["9487 Oak Dr", "77098"], ["6314 Magnolia Ct", "76147"], ["4451 Sycamore Ct", "76164"], ["5812 Poplar St", "64147"]]);
    expect(filled("list_price")).toEqual([["234 Poplar St", 256000]]);
    expect(filled("sqft")).toEqual([["4044 Elm St", 1983]]);
  });
  test("Legacy got better and Partner Feed got worse", () => {
    const trends = sourceTrends(buildHouses([second], []).stats, [before.stats]);
    const row = (source: string) => trends.find((trend) => trend.source === source);
    expect(row("Legacy")).toMatchObject({ rows: 8, problemRows: 1, previous: { rows: 39, problemRows: 21 } });
    expect(row("Partner Feed")).toMatchObject({ rows: 8, problemRows: 5, previous: { rows: 31, problemRows: 10 } });
  });
});
