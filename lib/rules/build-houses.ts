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

const NUMBER_FIELDS = [
  "beds", "baths", "year_built", "lot_sqft", "arv_estimate", "repair_estimate", "rent_estimate_monthly", "days_listed",
] as const;
/** Rule 6: these come from the most common value. */
const VOTE_FIELDS = [
  "property_type", "beds", "baths", "year_built", "lot_sqft", "arv_estimate", "repair_estimate", "rent_estimate_monthly",
] as const;
/** Rule 6: these come from the row with the newest listing date. */
const NEWEST_FIELDS = ["listed_date", "days_listed", "status"] as const;
/** Values where disagreement matters enough to ask a person. */
const ASK_FIELDS = ["list_price", "sqft", "zip"] as const;
const CORE_FIELDS: CoreField[] = ["list_price", "sqft", "zip", "beds", "baths"];

export const FIELD_NAMES: Record<Change["field"], string> = {
  list_price: "Price", sqft: "Size", zip: "ZIP", beds: "Beds", baths: "Baths", property_type: "Type",
  year_built: "Year built", lot_sqft: "Lot size", arv_estimate: "ARV", repair_estimate: "Repair estimate",
  rent_estimate_monthly: "Rent estimate", days_listed: "Days listed", status: "Status", listed_date: "Listing date",
  address: "Address", city: "City", state: "State", house: "House",
};

const money = (value: number) => `$${value.toLocaleString("en-US")}`;
const size = (value: number) => `${value.toLocaleString("en-US")} sq ft`;
const show = (field: string, value: string) =>
  field === "list_price" ? money(Number(value)) : field === "sqft" ? size(Number(value)) : value;

const NORMAL = {
  list_price: `${money(PRICE_RANGE.low)} to ${money(PRICE_RANGE.high)}`,
  sqft: `${SIZE_RANGE.low} to ${size(SIZE_RANGE.high)}`,
};

/** Turns original rows and human decisions into the clean list. Same input, same output. */
export function buildHouses(imports: ImportInput[], decisions: Decision[]): Result {
  const rows = imports.flatMap((file) => file.rows);
  const active = new Set(rows.map((row) => row.id));
  const usable = decisions
    .filter((decision) => decision.rowIds.every((id) => active.has(id)))
    .sort((a, b) => a.at.localeCompare(b.at));

  const arrival = joinRows(imports, []);
  const now = usable.length > 0 ? joinRows(imports, usable) : arrival;
  return { ...now, stats: countStats(rows.length, arrival.rows, arrival.houses) };
}

function joinRows(imports: ImportInput[], decisions: Decision[]) {
  const rejectedRows: RejectedRow[] = [];
  const cleanRows: CleanRow[] = [];
  const known = findRealCities(imports);
  for (const file of imports) {
    const orders = learnDateOrders(file.rows.map((row) => row.values.listed_date ?? ""));
    for (const row of file.rows) {
      const result = cleanRow(row, orders, known, decisions);
      if ("reason" in result) rejectedRows.push(result);
      else cleanRows.push(result);
    }
  }

  const groups = new Map<string, CleanRow[]>();
  for (const row of cleanRows) groups.set(row.houseKey, [...(groups.get(row.houseKey) ?? []), row]);
  const houses = [...groups.values()].map((group) => joinHouse(group, decisions));
  return { houses, rejectedRows, rows: cleanRows };
}

// ---------- One row ----------

/** Rule 3 compares a possible typo only with real cities we have already seen in the same state. */
function findRealCities(imports: ImportInput[]): Map<string, Set<string>> {
  const known = new Map<string, Set<string>>();
  for (const { values } of imports.flatMap((file) => file.rows)) {
    const state = cleanState(values.state ?? "");
    const city = cleanCity(values.city ?? "");
    if (!state || !city || !isRealCity(city, state)) continue;
    known.set(state, (known.get(state) ?? new Set()).add(city));
  }
  return known;
}

function cleanRow(
  row: SourceRow, orders: Record<string, DateOrder>, known: Map<string, Set<string>>, decisions: Decision[],
): CleanRow | RejectedRow {
  const raw = (field: Field) => (row.values[field] ?? "").trim();
  const reject = (reason: string) => ({ rowId: row.id, rowNumber: row.rowNumber, reason });

  // Rule 12: without these we cannot tell which house it is.
  if (!isUsableAddress(raw("address"))) return reject("No usable street address");
  const state = cleanState(raw("state"));
  if (!state) return reject("No usable state");
  const cityText = cleanCity(raw("city"));
  if (!cityText) return reject("No usable city");

  const fixes: RowFix[] = [];
  // `from` is the untouched original, so even removed spaces show up in the history.
  const fix = (field: Exclude<RowFix["field"], "house">, to: string, rule: RuleId, why: string) => {
    const from = row.values[field] ?? "";
    if (from !== to) fixes.push({ field, from, to, rule, why });
  };

  const address = addressLabel(raw("address"));
  fix("address", address, "format", "Same address, written our usual way");
  fix("state", state, "format", "Same state, written as a 2-letter code");

  const cityFix = fixCity(cityText, state, known.get(state) ?? new Set());
  const unclearKey = houseKeyOf(address, cityText, state);
  const picked = cityFix.kind === "unclear" ? findDecision(decisions, unclearKey, "city")?.value : null;
  const city = (picked && cleanCity(picked)) || cityFix.city;
  if (cityFix.kind === "fixed") {
    fix("city", cityLabel(city), "city_typo", "Not a real city, and one letter off from only one city we know");
  } else if (!picked) {
    fix("city", cityLabel(city), "format", "Same city, written our usual way");
  }

  const number = (field: Field) => {
    const value = cleanNumber(raw(field));
    if (value !== null && Number.isNaN(Number(raw(field)))) {
      fix(field as HouseField, String(value), "format", "Same number, without the extra symbols");
    }
    return value;
  };

  const doubts: CleanRow["doubts"] = {};
  const believable = (field: "list_price" | "sqft", range: { low: number; high: number }) => {
    const value = number(field);
    if (value === null || isBetween(value, range)) return value;
    doubts[field] = String(value);
    return null;
  };

  const zip = cleanZip(raw("zip"), state);
  if (zip.kind === "wrong_state") doubts.zip = zip.zip;
  if (zip.kind === "ok") fix("zip", zip.zip, "format", "ZIP+4 shortened to 5 digits");

  const listedDate = cleanDate(raw("listed_date"), orders);
  if (listedDate) {
    fix("listed_date", listedDate, "date", "Day and month order learned from the other dates in this file");
  }

  const numbers = Object.fromEntries(
    NUMBER_FIELDS.map((field) => {
      const value = number(field);
      return [field, value !== null && value >= 0 ? value : null];
    }),
  ) as Record<(typeof NUMBER_FIELDS)[number], number | null>;

  return {
    id: row.id,
    source: cleanText(raw("source").replace(/_/g, " ")) ?? "Unknown",
    address,
    city: cityLabel(city),
    cityFix: picked ? { kind: "ok", city } : cityFix,
    state,
    houseKey: houseKeyOf(address, city, state),
    values: {
      ...numbers,
      list_price: believable("list_price", PRICE_RANGE),
      sqft: believable("sqft", SIZE_RANGE),
      zip: zip.kind === "ok" ? zip.zip : null,
      property_type: cleanText(raw("property_type")),
      status: cleanText(raw("status")),
      listed_date: listedDate,
    },
    doubts,
    fixes,
  };
}

const houseKeyOf = (address: string, city: string, state: string) => `${addressKey(address)}|${city}|${state}`;

/** Decisions are in time order, so the last match is the newest. */
const findDecision = (decisions: Decision[], houseKey: string, field: Decision["field"]) =>
  decisions.findLast((decision) => decision.houseKey === houseKey && decision.field === field);

// ---------- One house ----------

function joinHouse(rows: CleanRow[], decisions: Decision[]): House {
  const { houseKey, address, city, state, cityFix } = rows[0];
  const rowIds = rows.map((row) => row.id);
  const values = { ...rows[0].values };
  const flags: string[] = [];
  const questions: Question[] = [];
  const changes: Change[] = rows.flatMap((row) =>
    row.fixes.map((fix) => ({ ...fix, houseKey, rowId: row.id, by: null, at: null })),
  );
  const log = (rowId: string | null, field: HouseField, from: string | null, to: string | null, rule: RuleId, why: string) =>
    changes.push({ houseKey, field, from, to, rule, why, rowId, by: null, at: null });
  const ask = (field: AskField, reason: AskReason, why: string, options: Option[]) =>
    questions.push({ houseKey, field, reason, why, options, holds: true, current: null, rowIds });

  if (cityFix.kind === "unknown") flags.push(`"${city}" is not on the US city list`);
  if (cityFix.kind === "unclear") {
    const options = cityFix.choices.map((choice) => ({ value: cityLabel(choice), rowIds: [], sources: [], warnings: [] }));
    ask("city", "unclear_city", `"${city}" could be more than one city.`, options);
  }

  for (const field of ASK_FIELDS) {
    const options = listOptions(rows, field);
    const doubts = [...new Set(rows.flatMap((row) => row.doubts[field] ?? []))];
    values[field] = null as never;

    if (options.length > 1) {
      ask(field, "disagree", `The rows give ${options.length} different values.`, options);
    } else if (options.length === 1) {
      setValue(values, field, options[0].value);
      for (const row of rows) {
        if (row.values[field] !== null) continue;
        log(row.id, field, row.doubts[field] ?? null, options[0].value, "fill", "Every other believable value for this house agrees");
      }
    } else if (doubts.length > 0) {
      const why = field === "zip"
        ? `This ZIP is not in ${state}.`
        : `No believable value. The normal range is ${NORMAL[field]}.`;
      ask(field, field === "zip" ? "wrong_state" : "not_believable", why, listDoubts(rows, field, field === "zip" ? "Belongs to another state" : "Outside the normal range"));
    } else if (field === "zip") {
      flags.push("ZIP missing");
    } else {
      ask(field, "missing", `No row gives a ${field === "sqft" ? "size" : "price"}.`, []);
    }
  }

  // Rule 9: ARV is only an estimate, so a price above it is a question and not an error.
  const price = values.list_price;
  const lowestArv = Math.min(...rows.flatMap((row) => row.values.arv_estimate ?? []));
  if (price !== null && price > lowestArv) {
    ask("list_price", "above_arv", `The price is above the ARV of ${money(lowestArv)}.`, listOptions(rows, "list_price"));
    values.list_price = null;
  }

  for (const field of VOTE_FIELDS) {
    const { winner, tied } = mostCommon(rows.flatMap((row) => row.values[field] ?? []));
    setValue(values, field, winner === null ? null : String(winner));
    if (tied.length > 0) flags.push(`${FIELD_NAMES[field]} left blank: rows say ${tied.join(" and ")}`);
    else if (winner === null && (field === "beds" || field === "baths")) flags.push(`${FIELD_NAMES[field]} missing`);
    for (const row of rows) {
      const from = row.values[field];
      if (from === winner || (winner === null && tied.length === 0)) continue;
      if (from === null) {
        if (winner !== null) log(row.id, field, null, String(winner), "fill", "Taken from the other rows for this house");
      } else {
        const why = winner === null ? "The rows are tied, so this is left blank" : "Most common value for this house";
        log(row.id, field, String(from), winner === null ? null : String(winner), "most_common", why);
      }
    }
  }

  const newestFirst = [...rows].sort((a, b) => (b.values.listed_date ?? "").localeCompare(a.values.listed_date ?? ""));
  for (const field of NEWEST_FIELDS) {
    const from = newestFirst.find((row) => row.values[field] !== null);
    setValue(values, field, from ? String(from.values[field]) : null);
    for (const row of rows) {
      if (!from || row.values[field] === from.values[field] || row.values[field] === null) continue;
      log(row.id, field, String(row.values[field]), String(from.values[field]), "newest_row", "Taken from the row with the newest listing date");
    }
  }

  // People have the last word.
  let open = questions;
  for (const field of ASK_FIELDS) {
    const decision = findDecision(decisions, houseKey, field);
    if (!decision?.value) continue;
    const before = values[field];
    setValue(values, field, decision.value);
    open = open.filter((question) => question.field !== field);
    if (field === "zip") flags.splice(0, flags.length, ...flags.filter((flag) => flag !== "ZIP missing"));
    changes.push({
      houseKey, field, from: before === null ? null : String(before), to: decision.value, rule: "person",
      why: decision.action === "edit" ? "Typed in by a person" : "Picked by a person",
      rowId: null, by: decision.by, at: decision.at,
    });
  }
  const verdict = findDecision(decisions, houseKey, "house");
  const rejected = verdict?.action === "reject";
  if (verdict && rejected) {
    changes.push({
      houseKey, field: "house", from: null, to: "rejected", rule: "person", why: "Rejected by a person",
      rowId: null, by: verdict.by, at: verdict.at,
    });
  }

  const status = rejected ? "rejected" : open.length > 0 ? "waiting" : "ready";
  return { key: houseKey, address, city, state, values, status, flags, notices: [], questions: open, rowIds, changes };
}

function setValue(values: HouseValues, field: HouseField, value: string | null) {
  const isText = ["zip", "property_type", "status", "listed_date"].includes(field);
  Object.assign(values, { [field]: value === null || isText ? value : Number(value) });
}

/** Every different believable value, with who said it and anything odd about their row. */
function listOptions(rows: CleanRow[], field: (typeof ASK_FIELDS)[number]): Option[] {
  const values = [...new Set(rows.flatMap((row) => row.values[field] ?? []))].map(String);
  return values
    .sort((a, b) => Number(a) - Number(b))
    .map((value) => toOption(value, rows.filter((row) => String(row.values[field]) === value), field, []));
}

function listDoubts(rows: CleanRow[], field: (typeof ASK_FIELDS)[number], warning: string): Option[] {
  const values = [...new Set(rows.flatMap((row) => row.doubts[field] ?? []))];
  return values.map((value) => toOption(value, rows.filter((row) => row.doubts[field] === value), field, [warning]));
}

function toOption(value: string, rows: CleanRow[], field: string, warnings: string[]): Option {
  const others = rows.flatMap((row) =>
    Object.entries(row.doubts)
      .filter(([other]) => other !== field)
      .map(([other, bad]) => `The same row has a hard-to-believe ${other === "list_price" ? "price" : other === "sqft" ? "size" : "ZIP"}: ${show(other, bad)}`),
  );
  return {
    value,
    rowIds: rows.map((row) => row.id),
    sources: [...new Set(rows.map((row) => row.source))],
    warnings: [...new Set([...warnings, ...others])],
  };
}

function mostCommon(values: (string | number)[]): { winner: string | number | null; tied: (string | number)[] } {
  const counts = new Map<string | number, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const top = Math.max(0, ...counts.values());
  const leaders = [...counts].filter(([, count]) => count === top).map(([value]) => value);
  return leaders.length === 1 ? { winner: leaders[0], tied: [] } : { winner: null, tied: leaders };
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
  for (const { field } of rows.flatMap((row) => row.fixes)) formatFixes[field] = (formatFixes[field] ?? 0) + 1;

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
