import { cleanCity, cleanState, isRealCity, learnDateOrders } from "./clean";
import { cleanRow, withFullAddressSplit, type CleanRow } from "./clean-row";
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
  return { houses: now.houses, rejectedRows: now.rejectedRows, stats: countStats(active.size, arrival.rows, arrival.houses) };
}

/** Reads the files in order. After each file come the decisions people made while it was the newest one for that house. */
function readFiles(imports: ImportInput[], decisions: Decision[]) {
  const houses = new Map<string, HouseSoFar>();
  const rows: CleanRow[] = [];
  const rejectedRows: RejectedRow[] = [];
  const { pickedCities, currentKey } = readCityChoices(decisions);

  for (const file of imports) {
    const dateOrders = learnDateOrders(file.rows.map((row) => row.values.listed_date ?? ""));
    const knownCities = findRealCities(file, houses);
    const groups = new Map<string, CleanRow[]>();
    for (const row of file.rows) {
      const result = cleanRow(row, { dateOrders, knownCities, pickedCities });
      if ("reason" in result) {
        rejectedRows.push(result);
        continue;
      }
      rows.push(result);
      const group = groups.get(result.houseKey);
      if (group) group.push(result);
      else groups.set(result.houseKey, [result]);
    }

    for (const [key, group] of groups) {
      const house = houses.get(key) ?? newHouse();
      houses.set(key, house);
      addRows(house, group, file.fileName);
    }

    const inThisFile = new Set(file.rows.map((row) => row.id));
    const readSoFar = new Set(rows.map((row) => row.id));
    for (const decision of decisions) {
      const isNow = decision.rowIds.some((id) => inThisFile.has(id)) && decision.rowIds.every((id) => readSoFar.has(id));
      const house = houses.get(currentKey(decision.houseKey));
      if (isNow && house) applyDecision(house, decision);
    }
  }
  return { houses: [...houses.values()].map(describeHouse), rejectedRows, rows };
}

/** Rule 3 compares a possible typo only with real cities in this file and in the houses saved before it. */
function findRealCities(file: ImportInput, houses: Map<string, HouseSoFar>): Map<string, Set<string>> {
  const known = new Map<string, Set<string>>();
  const saved = [...houses.values()].map(({ rows: [row] }) => row);
  for (const place of [...saved, ...file.rows.map((row) => withFullAddressSplit(row).values)]) {
    const state = cleanState(place.state ?? "");
    const city = cleanCity(place.city ?? "");
    if (!state || !city || !isRealCity(city, state)) continue;
    known.set(state, (known.get(state) ?? new Set()).add(city));
  }
  return known;
}

/** Picking a city changes a house's key, so answers given under the old key must follow it. */
function readCityChoices(decisions: Decision[]) {
  const pickedCities = new Map<string, { city: string; rowIds: string[] }>();
  for (const { field, houseKey, value, rowIds } of decisions) {
    const city = field === "city" && value ? cleanCity(value) : null;
    if (city) pickedCities.set(houseKey, { city, rowIds });
  }
  const currentKey = (key: string) => {
    const [address, , state] = key.split("|");
    const picked = pickedCities.get(key);
    return picked ? `${address}|${picked.city}|${state}` : key;
  };
  return { pickedCities, currentKey };
}

// ---------- Totals, all measured before any person decides ----------

function countStats(rowCount: number, rows: CleanRow[], houses: House[]): Stats {
  const byKey = new Map(houses.map((house) => [house.key, house]));
  const isBad = (row: CleanRow, field: CoreField) => row.values[field] === null;
  const ready = houses.filter((house) => house.status === "ready");

  const fields = Object.fromEntries(
    CORE_FIELDS.map((field) => {
      const bad = rows.filter((row) => isBad(row, field));
      return [field, {
        badRows: bad.length,
        filledRows: bad.filter((row) => byKey.get(row.houseKey)!.values[field] !== null).length,
        housesLeft: new Set(rows.map((row) => row.houseKey)).size - new Set(rows.filter((row) => !isBad(row, field)).map((row) => row.houseKey)).size,
      }];
    }),
  ) as Stats["fields"];

  const formatFixes: Record<string, number> = {};
  for (const { field } of rows.flatMap((row) => row.fixes.filter((fix) => fix.to !== null))) formatFixes[field] = (formatFixes[field] ?? 0) + 1;

  const sources = [...new Set(rows.map((row) => row.source))].sort().map((source) => {
    const own = rows.filter((row) => row.source === source);
    return { source, rows: own.length, problemRows: own.filter((row) => CORE_FIELDS.some((field) => isBad(row, field))).length };
  });

  return {
    rows: rowCount,
    houses: houses.length,
    ready: ready.length,
    waiting: houses.filter((house) => house.status === "waiting").length,
    rejected: houses.filter((house) => house.status === "rejected").length,
    complete: ready.filter((house) => CORE_FIELDS.every((field) => house.values[field] !== null)).length,
    joinedRows: rows.length - houses.length,
    fields, formatFixes, sources,
  };
}
