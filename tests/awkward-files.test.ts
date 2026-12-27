import { describe, expect, test } from "vitest";
import { buildHouses } from "@/lib/rules/build-houses";
import {
  addressKey, addressLabel, cityLabel, cleanCity, cleanDate, cleanNumber, cleanState, cleanZip, isRealCity, isUsableAddress, learnDateOrders,
} from "@/lib/rules/clean";
import { applyMatches, isBroken, matchHeadings, readCsv } from "@/lib/rules/read-csv";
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
    ["Asking Price", "list_price"], ["price", "list_price"], ["Street Address", "address"], ["Property Address", "address"],
    ["Living Area", "sqft"], ["Square Feet", "sqft"], ["Sq. Ft.", "sqft"], ["Zip Code", "zip"], ["postal code", "zip"], ["Bedrooms", "beds"],
    ["BR", "beds"], ["Bathrooms", "baths"], ["Yr Built", "year_built"], ["Days on Market", "days_listed"], ["ARV", "arv_estimate"],
    ["List Price ($)", "list_price"], [" LIST PRICE ", "list_price"],
  ])("%s is %s", (heading, field) => expect(matchHeadings([heading])).toEqual({ [heading]: field }));

  test.each(["size", "date", "value", "lot", "estimate", "name", "constructor", ""])("%o stays unknown", (heading) => {
    expect(matchHeadings([heading])).toEqual({});
  });
  test("our own name wins over a nickname, wherever it is", () => {
    expect(matchHeadings(["Price", "list_price"])).toEqual({ list_price: "list_price" });
  });
  test("two nicknames for the same field are left for a person", () => {
    expect(matchHeadings(["Price", "Asking Price", "City"])).toEqual({ City: "city" });
  });
  test("a renamed file reads the same as ours", () => {
    const [house] = housesIn("Street Address,Town/City,City,ST,State,Asking Price,Living Area\n1 Oak Street,x,Dallas,y,Texas,\"$200,000\",\"1,500 square feet\"");
    expect(house).toMatchObject({ address: "1 Oak St", status: "ready", values: { list_price: 200000, sqft: 1500 } });
  });
  test("unknown and missing columns are listed", () => {
    expect(read("address,city,state,sqft,color\n1 Oak St,Dallas,TX,1500,red")).toMatchObject({ unknown: ["color"], missing: ["list_price"] });
    expect(read(`${HEAD},constructor\n${GOOD},x`).unknown).toEqual(["constructor"]);
  });
  test("the same heading twice uses the first and shows the second", () => {
    const result = read(`${HEAD},sqft\n${GOOD},9999`);
    expect(result.unknown).toEqual(["sqft_1"]);
    expect(applyMatches(result.rows[0], result.matches).sqft).toBe("1500");
  });
});

describe("file shapes", () => {
  test.each([
    ["a hidden mark at the start", `\uFEFF${HEAD}\n${GOOD}`],
    ["Windows line endings", `${HEAD}\r\n${GOOD}\r\n`],
    ["blank lines", `\n${HEAD}\n\n${GOOD}\n,,,,\n\n`],
    ["semicolons", `${HEAD}\n${GOOD}`.replaceAll(",", ";")],
    ["tabs", `${HEAD}\n${GOOD}`.replaceAll(",", "\t")],
    ["an empty last column", `${HEAD},\n${GOOD},`],
    ["extra commas at the end of a row", `${HEAD}\n${GOOD},,`],
    ["every cell in quotes", `${HEAD}\n${GOOD}`.replace(/[^,\n]+/g, '"$&"')],
  ])("%s", (_, text) => {
    const [house] = housesIn(text);
    expect(house).toMatchObject({ address: "1 Oak St", status: "ready", values: { list_price: 200000, sqft: 1500 } });
    expect(read(text).unknown).toEqual([]);
  });
  test("semicolons with commas inside the numbers", () => {
    const [house] = housesIn("address;city;state;list_price;sqft\n1 Oak St;Dallas;TX;$200,000;1,500 sqft\n2 Oak St;Dallas;TX;$1,200,000;1,600");
    expect(house.values).toMatchObject({ list_price: 200000, sqft: 1500 });
  });
  test("commas and new lines inside quotes", () => {
    const [house] = housesIn(`${HEAD}\n"1 Oak St,\nUnit 4",Dallas,TX,"$200,000","1,500 sqft"`);
    expect(house).toMatchObject({ address: "1 Oak St Unit 4", values: { list_price: 200000, sqft: 1500 } });
  });
  test("no source column", () => {
    const { rows, matches } = read(`${HEAD}\n${GOOD}`);
    const input = [{ id: "r1", rowNumber: 1, values: applyMatches(rows[0], matches) }];
    expect(buildHouses([{ id: "f", fileName: "f.csv", rows: input }], []).stats.sources).toEqual([{ source: "Unknown", rows: 1, problemRows: 1 }]);
  });
  test("a short row has blanks at the end", () => {
    expect(housesIn(`${HEAD}\n1 Oak St,Dallas,TX,200000`)[0].questions[0]).toMatchObject({ field: "sqft", reason: "missing" });
  });
});

describe("files we stop with a clear message", () => {
  test.each([["", "empty"], ["\uFEFF \n\n", "empty"], [`${HEAD}\n`, "no rows"], [`${HEAD}\n,,,,\n`, "no rows"]])("%o", (text, part) => {
    expect(message(text)).toContain(part);
  });
  test("a price with a comma and no quotes rejects only its own row", () => {
    const file = readCsv(`${HEAD}\n${GOOD}\n2 Oak St,Dallas,TX,$144,000,1500\n3 Oak St,Dallas,TX,150000,1500`);
    if (!file.ok) throw new Error(file.message);
    const rows = file.rows.map((raw, i) => ({ id: `${i + 1}`, rowNumber: i + 1, values: applyMatches(raw, file.matches), broken: isBroken(raw) }));
    const { houses, rejectedRows } = buildHouses([{ id: "a", fileName: "a", rows }], []);
    expect(houses).toHaveLength(2);
    expect(rejectedRows).toEqual([expect.objectContaining({ rowNumber: 2, reason: expect.stringContaining("more values than") })]);
    expect(file.headings).not.toContain(Object.keys(file.rows[1]).at(-1));
  });
  test("a shifted row is noticed even when the value left over is blank", () => {
    const { rows } = read(`${HEAD},notes\n1 Oak St,Dallas,TX,150000,1500,\n2 Oak St,Dallas,TX,$144,000,1500,`);
    expect(rows.map(isBroken)).toEqual([false, true]);
  });
  test("a comma at the end of every row is harmless", () => {
    const { rows } = read(`${HEAD}\n1 Oak St,Dallas,TX,150000,1500,\n2 Oak St,Dallas,TX,144000,1500,`);
    expect(rows.map(isBroken)).toEqual([false, false]);
  });
  test("a file with far too many columns is stopped", () => {
    expect(message(`${HEAD},${Array.from({ length: 200 }, (_, i) => `c${i}`).join()}\n${GOOD}`)).toContain("columns");
  });
  test("a quote that never closes would swallow the rows after it", () => {
    expect(message(`${HEAD}\n"1 Oak St,Dallas,TX,200000,1500\n2 Oak St,Dallas,TX,200000,1500`)).toMatch(/^Row 1 has a quote/);
    expect(message(`"address,city\n1 Oak St,Dallas`)).toMatch(/^The heading line has a quote/);
  });
  test("too many rows", () => expect(message(`${HEAD}\n${`${GOOD}\n`.repeat(5001)}`)).toContain("5000"));
});

describe("odd addresses", () => {
  test.each([
    ["12 Stephens", "12 Stephens"], ["500 W Sterling", "500 W Sterling"], ["12 Unity", "12 Unity"], ["12 Elm St Apt4b", "12 Elm St Unit 4B"],
    ["100 North Street", "100 North St"], ["12 Court St", "12 Court St"], ["12 135TH ST", "12 135th St"], ["12 St. Charles Ave", "12 St Charles Ave"],
  ])("%s is shown as %s", (raw, label) => expect(addressLabel(raw)).toBe(label));
  test("North Street and N Street are two streets", () => {
    expect(addressKey("100 North St")).not.toBe(addressKey("100 N St"));
    expect(addressKey("100 North Elm St")).toBe(addressKey("100 N Elm St"));
  });
  test.each(["PO Box 12", "12", "12 #4", "12 Apt 4", "n/a", "-"])("%s is not a usable address", (raw) => expect(isUsableAddress(raw)).toBe(false));
});

test("words that JavaScript uses itself are only words", () => {
  expect(addressLabel("12 Old Constructor Rd")).toBe("12 Old Constructor Rd");
  expect(cleanState("constructor")).toBeNull();
  expect(cleanCity("Constructor")).toBe("constructor");
});

describe("odd cities", () => {
  test("St. Louis and Saint Louis are one real city", () => {
    expect(cleanCity("Saint Louis")).toBe(cleanCity("St. Louis"));
    expect(isRealCity(cleanCity("Saint Louis")!, "MO")).toBe(true);
  });
  test("accents do not hide a real city", () => expect(isRealCity(cleanCity("Cañon City")!, "CO")).toBe(true));
  test.each([["McKinney", "McKinney"], ["Winston-Salem", "Winston-Salem"], ["KANSAS CITY", "Kansas City"]])("%s is shown as %s", (raw, label) =>
    expect(cityLabel(cleanCity(raw)!)).toBe(label));
});

describe("odd numbers, ZIPs and dates", () => {
  test.each([
    ["1,2,3", null], ["$-5", -5], ["200k", 200000], ["$475K", 475000], ["$1.2M", null], ["1e6", null], ["200000-210000", null], ["1575 SF", 1575], ["1,575 Square Feet", 1575],
    ["$ 200,000 USD", 200000],
  ])("%s reads as %s", (raw, value) => expect(cleanNumber(raw)).toBe(value));
  test.each([["75201.0", "75201"], ["752019363", "75201"], ["7520.0", null], ["7520I", null]])("ZIP %s reads as %s", (raw, zip) =>
    expect(cleanZip(raw, "TX").zip).toBe(zip));
  test("dates with a time still show which number is the day", () => {
    const orders = learnDateOrders(["25/12/2026 10:30", "3/4/2026"]);
    expect(cleanDate("3/4/2026 09:00", orders)).toBe("2026-04-03");
  });
  test("an impossible date proves nothing", () => {
    expect(learnDateOrders(["5/25/2026", "99/99/2026", "45/1/2026"])).toEqual({ "/": "month_first" });
  });

  test("text we cannot read is shown to the person, not hidden", () => {
    const house = one({ list_price: "1.2M" });
    expect(house.questions[0]).toMatchObject({ reason: "missing" });
    expect(house.questions[0].why).toContain('"1.2M"');
    expect(house.changes).toContainEqual(expect.objectContaining({ field: "list_price", from: "1.2M", to: null }));
  });
  test("a date we cannot read leaves a note", () => {
    const house = one({ listed_date: "3/4/2026" });
    expect(house).toMatchObject({ status: "ready", values: { listed_date: null } });
    expect(house.flags.join()).toContain("3/4/2026");
    expect(one({ listed_date: "5/25/26" }).flags.join()).toContain("5/25/26");
    expect(one({ listed_date: "" }).flags).toEqual([]);
  });
  test("a short ZIP that was left out is in the history", () => {
    expect(one({ zip: "7520" }).changes).toContainEqual(expect.objectContaining({ field: "zip", from: "7520", to: null }));
  });
  test("negative beds and days count as missing", () => {
    expect(one({ beds: "-3", days_listed: "-1" })).toMatchObject({ values: { beds: null, days_listed: null }, flags: ["Beds missing"] });
  });
  test("a three-way tie is blank", () => {
    const [house] = buildHouses([file([{ beds: "2" }, { beds: "3" }, { beds: "4" }])], []).houses;
    expect(house.flags).toEqual(["Beds left blank: rows say 2 and 3 and 4"]);
  });
});

describe("a full address in one box", () => {
  const blank = { city: "", state: "", zip: "" };
  const split = (address: string, rest = blank) => buildHouses([file([{ address, ...rest }])], []);
  test("is split when city, state and ZIP are all blank", () => {
    const [house] = split("1702 Cedar Ridge Rd, Jacksonville, FL 32207").houses;
    expect(house).toMatchObject({ address: "1702 Cedar Ridge Rd", city: "Jacksonville", state: "FL", values: { zip: "32207" } });
    expect(house.changes).toContainEqual(expect.objectContaining({ field: "city", from: "", to: "Jacksonville", why: expect.stringContaining("full address") }));
  });
  test("keeps the unit, and works without a ZIP", () => {
    expect(split("12 Elm St, Apt 4, Fort Worth, Texas").houses[0]).toMatchObject({ address: "12 Elm St Unit 4", city: "Fort Worth", state: "TX" });
  });
  test("joins the same house written the usual way", () => {
    const both = buildHouses([file([{}, { address: "10 Oak St, Dallas, TX 75201", ...blank }])], []);
    expect(both.houses.map((house) => house.rowIds.length)).toEqual([2]);
  });
  test("is left alone when any of the three is filled, or the end is not a state", () => {
    expect(split("12 Elm St, Dallas, TX 75201", { ...blank, city: "Dallas" }).houses).toHaveLength(0);
    expect(split("12 Elm St, Dallas, Nowhere").houses).toHaveLength(0);
  });
});
