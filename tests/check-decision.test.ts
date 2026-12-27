import { expect, test } from "vitest";
import { buildHouses } from "@/lib/rules/build-houses";
import { checkAnswer } from "@/lib/rules/check-decision";
import { exportHouses } from "@/lib/rules/export-csv";
import { file } from "./helpers";

const [house] = buildHouses([file([{}])], []).houses;

test.each([["0.4"], ["0"], ["-5"], ["big"], [""]])("a price of %s is refused", (value) => {
  expect(checkAnswer(house, { field: "list_price", value }).ok).toBe(false);
});
test("an unusual but possible price is allowed", () => {
  expect(checkAnswer(house, { field: "list_price", value: "$9,500" })).toEqual({ ok: true, value: "9500" });
});
test("a formula with a line break is made harmless too", () => {
  const [odd] = buildHouses([file([{ property_type: "=1+1" }])], []).houses;
  odd.values.property_type = "=1+1\nx";
  expect(exportHouses([odd])).toContain("'=1+1\nx");
});
