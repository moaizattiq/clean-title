import { describe, expect, test } from "vitest";
import { buildHouses } from "@/lib/rules/build-houses";
import {
  addressKey, addressLabel, cleanCity, cleanDate, cleanNumber, cleanState, cleanZip, fixCity, isOneLetterOff,
  isUsableAddress, learnDateOrders,
} from "@/lib/rules/clean";
import type { Decision, Field } from "@/lib/rules/types";
import { file } from "./helpers";

const build = (rows: Partial<Record<Field, string>>[], decisions: Decision[] = []) =>
  buildHouses([file(rows)], decisions);

describe("rule 1: same house", () => {
  test.each([
    ["1238 Ash Drive", "1238 ASH DR"],
    [" 1238  Ash Dr. ", "1238 Ash Dr"],
    ["12 135th Street", "12 135 St"],
    ["12 North Elm Rd", "12 N Elm Road"],
    ["12 Elm St Apt 4", "12 Elm St #4"],
    ["12 Elm St, Unit 4", "12 Elm St apt. 4"],
  ])("%s = %s", (a, b) => expect(addressKey(a)).toBe(addressKey(b)));

  test.each([
    ["12 Elm St Apt 4", "12 Elm St Apt 5"],
    ["12 Elm St", "12 Elm Ave"],
    ["12 Elm St", "14 Elm St"],
  ])("%s is not %s", (a, b) => expect(addressKey(a)).not.toBe(addressKey(b)));

  test("the same address in another city is another house", () => {
    expect(build([{}, { city: "Houston", zip: "77001" }]).houses).toHaveLength(2);
  });
  test("the label is easy to read", () => expect(addressLabel("12 ELM STREET apt 4b")).toBe("12 Elm St Unit 4B"));
});

describe("rule 2: format", () => {
  test.each([
    ["$144,000.0", 144000], ["1,575 sqft", 1575], ["1575 sq ft", 1575], ["2.5", 2.5], ["", null], ["n/a", null],
    ["12,34", null], ["about 200", null],
  ])("%s reads as %s", (raw, value) => expect(cleanNumber(raw)).toBe(value));
  test("state names become codes", () => {
    expect([cleanState("texas"), cleanState("Tx"), cleanState("Texazz")]).toEqual(["TX", "TX", null]);
  });
  test.each([["Mich.", "MI"], ["Penn", "PA"], ["Ariz.", "AZ"], ["Calif", "CA"], ["Tenn.", "TN"], ["W. Va.", "WV"], ["Wash", "WA"]])(
    "%s is %s", (raw, code) => expect(cleanState(raw)).toBe(code));
  test("removed spaces are in the history too", () => {
    const [house] = build([{ city: " Dallas " }]).houses;
    expect(house.changes).toContainEqual(expect.objectContaining({ field: "city", from: " Dallas ", to: "Dallas" }));
  });
  test("spaces around a number are in the history", () => {
    const [house] = build([{ list_price: " 200000 ", sqft: "1500 " }]).houses;
    expect(house.changes).toContainEqual(expect.objectContaining({ field: "list_price", from: " 200000 ", to: "200000" }));
    expect(house.changes).toContainEqual(expect.objectContaining({ field: "sqft", from: "1500 ", to: "1500" }));
  });
  test("Ft becomes Fort", () => expect(cleanCity(" Ft.  WORTH ")).toBe("fort worth"));
});

describe("rule 3: city typos", () => {
  test.each([["kansas cty", "kansas city", true], ["dalas", "dallas", true], ["austin", "justin", true],
    ["dallas", "dallas", false], ["dlaals", "dallas", false], ["da", "dallas", false]])(
    "%s and %s: %s", (a, b, close) => expect(isOneLetterOff(a, b)).toBe(close));
  test("a typo becomes the city in the file", () => {
    const { houses } = build([{ city: "Dallas" }, { city: "Dalas", address: "12 Oak St" }]);
    expect(houses.map((h) => h.city)).toEqual(["Dallas", "Dallas"]);
  });
  test("real cities never change", () => {
    const { houses } = build([{ city: "Austin" }, { city: "Austin", address: "2 A St" }, { city: "Justin", address: "3 A St" }]);
    expect(houses.map((h) => h.city)).toEqual(["Austin", "Austin", "Justin"]);
  });
  test("two possible cities ask a person", () => {
    expect(fixCity("xustin", "TX", new Set(["austin", "justin"]))).toMatchObject({ kind: "unclear" });
    const { houses } = build([{ city: "Austin" }, { city: "Justin", address: "2 A St" }, { city: "Xustin", address: "3 A St" }]);
    expect(houses[2].questions[0]).toMatchObject({ field: "city", reason: "unclear_city" });
  });
  test("an unknown city with no close match goes through with a note", () => {
    const [house] = build([{ city: "Zzyzx Falls" }]).houses;
    expect(house.status).toBe("ready");
    expect(house.flags.join()).toContain("Zzyzx Falls");
  });
});

describe("rule 4: dates", () => {
  const orders = learnDateOrders(["17-11-2026", "03-04-2026", "5/25/2026", "03/04/2026", "01.02.2026"]);
  test("each separator is learned from the file", () => {
    expect(orders).toEqual({ "-": "day_first", "/": "month_first", ".": "unclear" });
    expect(cleanDate("03-04-2026", orders)).toBe("2026-04-03");
    expect(cleanDate("03/04/2026", orders)).toBe("2026-03-04");
  });
  test("unclear and impossible dates are blank", () => {
    expect(cleanDate("01.02.2026", orders)).toBeNull();
    expect(cleanDate("2026-02-30", orders)).toBeNull();
  });
  test("mixed proof leaves only the unclear dates blank", () => {
    const mixed = learnDateOrders(["17/11/2026", "5/25/2026"]);
    expect(cleanDate("17/11/2026", mixed)).toBe("2026-11-17");
    expect(cleanDate("5/25/2026", mixed)).toBe("2026-05-25");
    expect(cleanDate("3/4/2026", mixed)).toBeNull();
  });
});

describe("rules 5 and 6: gaps and small conflicts", () => {
  test("a gap is filled when the other rows agree", () => {
    const [house] = build([{ sqft: "" }, { sqft: "1500" }]).houses;
    expect(house).toMatchObject({ status: "ready", values: { sqft: 1500 } });
  });
  test("a gap is not filled when they disagree", () => {
    const [house] = build([{ list_price: "12" }, { list_price: "128000" }, { list_price: "129000" }]).houses;
    expect(house.questions[0].reason).toBe("disagree");
    expect(house.values.list_price).toBeNull();
  });
  test("the most common value wins", () => {
    expect(build([{ beds: "3" }, { beds: "4" }, { beds: "3" }]).houses[0].values.beds).toBe(3);
  });
  test("a tie is blank with a note", () => {
    const [house] = build([{ beds: "3" }, { beds: "4" }]).houses;
    expect(house.values.beds).toBeNull();
    expect(house.status).toBe("ready");
    expect(house.flags.join()).toContain("Beds");
  });
  test("listing details come from the newest row", () => {
    const [house] = build([
      { listed_date: "2026-06-01", status: "Pending", days_listed: "2" },
      { listed_date: "2026-05-01", status: "New", days_listed: "30" },
    ]).houses;
    expect(house.values).toMatchObject({ listed_date: "2026-06-01", status: "Pending", days_listed: 2 });
  });
});

describe("rules 7 to 11: ask or flag", () => {
  test.each([["9999", "waiting"], ["10000", "ready"], ["5000000", "ready"], ["5000001", "waiting"], ["", "waiting"]])(
    "price %s is %s", (list_price, status) =>
      expect(build([{ list_price, arv_estimate: "" }]).houses[0].status).toBe(status));
  test.each([["299", "waiting"], ["300", "ready"], ["20000", "ready"], ["20001", "waiting"]])(
    "size %s is %s", (sqft, status) => expect(build([{ sqft }]).houses[0].status).toBe(status));
  test("a price above ARV asks, and a price equal to ARV does not", () => {
    expect(build([{ list_price: "300001" }]).houses[0].questions[0].reason).toBe("above_arv");
    expect(build([{ list_price: "300000" }]).houses[0].status).toBe("ready");
  });
  test("a ZIP from another state asks", () => {
    expect(build([{ zip: "30301" }]).houses[0].questions[0]).toMatchObject({ field: "zip", reason: "wrong_state" });
  });
  test("a missing or 4-digit ZIP goes through, never padded", () => {
    const { houses } = build([{ zip: "" }, { zip: "7520", address: "2 A St" }]);
    expect(houses.map((h) => [h.status, h.values.zip])).toEqual([["ready", null], ["ready", null]]);
    expect(cleanZip("75236-9363", "TX")).toEqual({ kind: "ok", zip: "75236" });
  });
  test("a house with two problems has two questions", () => {
    expect(build([{ list_price: "12", sqft: "120" }]).houses[0].questions).toHaveLength(2);
  });
});

describe("rule 12: reject", () => {
  test.each([[{ address: "" }], [{ address: "Oak St" }], [{ city: "" }], [{ state: "" }], [{ state: "ZZ" }]])(
    "%o is rejected and listed", (row) => {
      const result = build([row]);
      expect(result.houses).toEqual([]);
      expect(result.rejectedRows).toHaveLength(1);
    });
  test("addresses like 84-19 253 St are usable", () => expect(isUsableAddress("84-19 253 St")).toBe(true));
});

describe("decisions", () => {
  const decide = (change: Partial<Decision>): Decision => ({
    id: "d1", houseKey: "10 oak st|dallas|TX", field: "list_price", action: "approve", value: "322000",
    rowIds: ["import-1:1", "import-1:2"], by: "Maria", at: "2026-12-27T20:00:00Z", ...change,
  });
  const twoPrices = [{ list_price: "322000", arv_estimate: "" }, { list_price: "341000", arv_estimate: "" }];

  test("a person's pick makes the house ready and is in its history", () => {
    const [house] = build(twoPrices, [decide({})]).houses;
    expect(house).toMatchObject({ status: "ready", values: { list_price: 322000 } });
    expect(house.changes).toContainEqual(expect.objectContaining({ rule: "person", by: "Maria", to: "322000" }));
  });
  test("the newest decision wins", () => {
    const later = decide({ id: "d2", value: "341000", at: "2026-12-27T21:00:00Z" });
    expect(build(twoPrices, [later, decide({})]).houses[0].values.list_price).toBe(341000);
  });
  test("a decision about rows that are gone does not count", () => {
    expect(build(twoPrices, [decide({ rowIds: ["other:1"] })]).houses[0].status).toBe("waiting");
  });
  test("a rejected house stays out", () => {
    const [house] = build(twoPrices, [decide({ field: "house", action: "reject", value: null })]).houses;
    expect(house.status).toBe("rejected");
  });
  test("decisions do not change how the file scored on arrival", () => {
    expect(build(twoPrices, [decide({})]).stats).toMatchObject({ ready: 0, waiting: 1 });
  });
});
