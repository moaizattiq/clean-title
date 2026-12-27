import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { TOWN_HOUSES } from "@/components/start/town-houses";
import { buildHouses } from "@/lib/rules/build-houses";
import { applyMatches, readCsv } from "@/lib/rules/read-csv";

test("the town on the start page is the real sample file", () => {
  const file = readCsv(readFileSync("public/samples/messy-properties.csv", "utf8"));
  if (!file.ok) throw new Error(file.message);
  const rows = file.rows.map((raw, i) => ({ id: `${i + 1}`, rowNumber: i + 1, values: applyMatches(raw, file.matches) }));
  const { houses } = buildHouses([{ id: "sample", fileName: "sample", rows }], []);
  const code = (type: string, count: number, waiting: boolean) => `${type}${count}${waiting ? "!" : ""}`;
  expect(TOWN_HOUSES.map((house) => code(house.type, house.rows, house.waiting)).sort())
    .toEqual(houses.map((house) => code(String(house.values.property_type)[0], house.rowIds.length, house.status === "waiting")).sort());
});
