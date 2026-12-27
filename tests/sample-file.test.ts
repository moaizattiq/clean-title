import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { buildHouses } from "@/lib/rules/build-houses";
import { applyMatches, readCsv } from "@/lib/rules/read-csv";

const csv = readFileSync("public/samples/messy-properties.csv", "utf8");
const parsed = readCsv(csv);
if (!parsed.ok) throw new Error(parsed.message);
const rows = parsed.rows.map((row, i) => ({
  id: `r${i + 1}`, rowNumber: i + 1, values: applyMatches(row, parsed.matches),
}));
const { houses, stats, rejectedRows } = buildHouses([{ id: "sample", fileName: "sample", rows }], []);
const house = (address: string) => houses.find((h) => h.address === address)!;

test("187 rows become 120 houses", () => {
  expect(stats).toMatchObject({ rows: 187, houses: 120, joinedRows: 67 });
  const shared = houses.filter((h) => h.rowIds.length > 1);
  expect(shared).toHaveLength(30);
  expect(shared.flatMap((h) => h.rowIds)).toHaveLength(97);
  expect(rejectedRows).toEqual([]);
});

test("105 houses are ready, 68 are complete and 15 wait", () => {
  expect(stats).toMatchObject({ ready: 105, waiting: 15, rejected: 0, complete: 68 });
  const asked = houses.flatMap((h) => h.questions.map((q) => `${q.field} ${q.reason}`)).sort();
  const count = (kind: string) => asked.filter((a) => a === kind).length;
  expect(count("list_price disagree")).toBe(3);
  expect(asked.filter((a) => a.startsWith("list_price"))).toHaveLength(8);
  expect(asked.filter((a) => a.startsWith("sqft"))).toHaveLength(7);
  expect(asked).toHaveLength(15);
});

test("each field has the expected bad, filled and left counts", () => {
  expect(stats.fields).toEqual({
    list_price: { badRows: 10, filledRows: 5, housesLeft: 5 },
    sqft: { badRows: 16, filledRows: 9, housesLeft: 7 },
    zip: { badRows: 27, filledRows: 7, housesLeft: 20 },
    beds: { badRows: 20, filledRows: 8, housesLeft: 12 },
    baths: { badRows: 21, filledRows: 9, housesLeft: 12 },
  });
});

test("format fixes are counted by kind", () => {
  expect(stats.formatFixes).toMatchObject({ city: 66, list_price: 12, sqft: 5, zip: 5, listed_date: 134 });
});

test("problem rows are counted by source", () => {
  const bySource = Object.fromEntries(stats.sources.map((s) => [s.source, [s.problemRows, s.rows]]));
  expect(bySource).toEqual({
    Legacy: [21, 39], "Manual Entry": [19, 42], "County Records": [17, 38],
    "Agent Spreadsheet": [14, 37], "Partner Feed": [10, 31],
  });
});

test("4347 Ash Ave asks which price is right and warns about the county row", () => {
  const [question] = house("4347 Ash Ave").questions;
  expect(question).toMatchObject({ field: "list_price", reason: "disagree" });
  expect(question.options.map((o) => o.value)).toEqual(["322000", "341000"]);
  expect(question.options[1].sources).toEqual(["County Records"]);
  expect(question.options[1].warnings.join()).toContain("45,000");
});

test("3240 Elm Ct replaces the junk price with the one the other rows agree on", () => {
  const elm = house("3240 Elm Ct");
  expect(elm.values.list_price).toBe(128000);
  expect(elm.changes).toContainEqual(
    expect.objectContaining({ field: "list_price", from: "9999999", to: "128000", rule: "fill" }),
  );
});

test("houses that only look alike stay apart", () => {
  expect(house("7561 Ash Ave").key).not.toBe(house("8936 Ash Blvd").key);
});

test("no house loses its listing date", () => {
  expect(houses.filter((h) => h.values.listed_date === null)).toEqual([]);
});
