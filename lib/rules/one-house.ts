import { cityLabel } from "./clean";
import type { CleanRow } from "./clean-row";
import { FIELD_NAMES, NORMAL_RANGE, money, show } from "./labels";
import type { AskField, AskReason, Change, Decision, House, HouseField, HouseValues, Option, Question, RuleId } from "./types";

/** Rule 6: these come from the most common value. */
const VOTE_FIELDS = [
  "property_type", "beds", "baths", "year_built", "lot_sqft", "arv_estimate", "repair_estimate", "rent_estimate_monthly",
] as const;
/** Rule 6: these come from the row with the newest listing date. */
const NEWEST_FIELDS = ["listed_date", "days_listed", "status"] as const;
/** Values where disagreement matters enough to ask a person. */
const ASK_FIELDS = ["list_price", "sqft", "zip"] as const;
type BigField = (typeof ASK_FIELDS)[number];

/** Rule 13: a later price may be this far from the first accepted price. */
const PRICE_STEP_PERCENT = 20;

/** One house while its files are read in order. `values` holds what we trust so far, and null means nothing yet. */
export type HouseSoFar = {
  rows: CleanRow[];
  values: HouseValues;
  firstPrice: number | null;
  /** The newest decision a person made about each field. */
  decided: Partial<Record<BigField, Decision>>;
  /** Rule 14: values from later files that wait for a person. */
  pending: { field: BigField; value: string; why: string }[];
  /** Rule 15: what a person should know but does not need to answer. */
  notices: { field: BigField; text: string }[];
  rejected: boolean;
  /** True once the house was ready. After that, a later file can ask about it but cannot hold it back. */
  wasReady: boolean;
  changes: Change[];
};

export const newHouse = (): HouseSoFar => ({
  rows: [],
  values: {
    zip: null, property_type: null, beds: null, baths: null, sqft: null, year_built: null, lot_sqft: null, list_price: null,
    arv_estimate: null, repair_estimate: null, rent_estimate_monthly: null, days_listed: null, status: null, listed_date: null,
  },
  firstPrice: null, decided: {}, pending: [], notices: [], rejected: false, wasReady: false, changes: [],
});

/** Adds one file's rows for this house. While a value is missing, all rows count. Once it is trusted, new rows are compared with it. */
export function addRows(house: HouseSoFar, fresh: CleanRow[], fileName: string) {
  if (house.rows.length > 0 && describeHouse(house).status === "ready") house.wasReady = true;
  house.rows.push(...fresh);
  for (const row of fresh) {
    for (const { field, from, to, rule, why } of row.fixes) log(house, row.id, field, from, to, rule, why);
  }

  for (const field of ASK_FIELDS) {
    if (house.values[field] === null) findValue(house, field, fresh, fileName);
    else compareWithTrusted(house, field, fresh);
  }
  for (const field of VOTE_FIELDS) vote(house, field, fresh, fileName);
  for (const field of NEWEST_FIELDS) takeNewest(house, field, fresh, fileName);
}

const fillReason = (row: CleanRow, fresh: CleanRow[], fileName: string) =>
  fresh.includes(row) ? "Every other believable value for this house agrees" : `Filled from a later file, ${fileName}`;

/** Rules 5 and 16: a value is trusted when every believable row agrees. Otherwise `openQuestions` asks. */
function findValue(house: HouseSoFar, field: BigField, fresh: CleanRow[], fileName: string) {
  const [value, ...others] = believableValues(house.rows, field);
  if (value === undefined || others.length > 0) return;
  if (field === "list_price") {
    if (Number(value) > lowestArv(house.rows)) return; // rule 9
    house.firstPrice = Number(value);
  }
  setValue(house.values, field, value);
  for (const row of house.rows) {
    if (row.values[field] === null) log(house, row.id, field, row.doubts[field] ?? null, value, "fill", fillReason(row, fresh, fileName));
  }
}

/** Rules 13, 14 and 15: a later file has something to say about a value we already trust. */
function compareWithTrusted(house: HouseSoFar, field: BigField, fresh: CleanRow[]) {
  const trusted = String(house.values[field]);
  for (const row of fresh) {
    if (row.values[field] !== null || row.doubts[field] === trusted) continue;
    log(house, row.id, field, row.doubts[field] ?? null, trusted, "fill", "Nothing believable here, so the saved value stays");
  }

  const values = believableValues(fresh, field);
  for (const value of values.filter((value) => value !== trusted)) {
    const decision = house.decided[field];
    if (decision && turnedDown(house, decision, field).includes(value)) {
      const text = `A new file says ${show(field, value)} again. We kept ${decision.by}'s ${show(field, trusted)}.`;
      if (!house.notices.some((notice) => notice.text === text)) house.notices.push({ field, text });
      continue;
    }
    const why = values.length > 1 ? "The new file gives more than one value." : reasonToAsk(house, field, Number(value), fresh);
    if (why) {
      if (!house.pending.some((item) => item.field === field && item.value === value)) house.pending.push({ field, value, why });
    } else {
      setValue(house.values, field, value);
      const source = fresh.find((row) => String(row.values[field]) === value)!;
      log(house, source.id, field, trusted, value, "later_price",
        `Newer price, within ${PRICE_STEP_PERCENT}% of the first accepted price of ${money(house.firstPrice!)}`);
    }
  }
}

/** Rule 13. Returns null when a new price can go through without a person. */
function reasonToAsk(house: HouseSoFar, field: BigField, price: number, fresh: CleanRow[]): string | null {
  if (field !== "list_price") return `A later file gives a different ${field === "sqft" ? "size" : "ZIP"}.`;
  const { decided, firstPrice, pending, values, rows } = house;
  if (decided.list_price) return `${decided.list_price.by} already decided this price.`;
  if (pending.some((item) => item.field === "list_price")) return "Another new price is already waiting for an answer.";

  const arv = Math.min(values.arv_estimate ?? Infinity, lowestArv(fresh));
  if (price > arv) return `The new price is above the ARV of ${money(arv)}.`;

  const oldRows = rows.filter((row) => !fresh.includes(row));
  const oldDate = newestDate(oldRows, values.list_price!);
  const newDate = newestDate(fresh, price);
  if (!oldDate || !newDate) return "A listing date is missing, so we cannot tell which price is newer.";
  if (newDate <= oldDate) return "The new file's listing date is not newer.";

  const isSmall = Math.abs(price - firstPrice!) * 100 <= firstPrice! * PRICE_STEP_PERCENT;
  return isSmall ? null : `The new price is more than ${PRICE_STEP_PERCENT}% away from the first accepted price of ${money(firstPrice!)}.`;
}

/** The newest listing date among the rows that gave this price. */
const newestDate = (rows: CleanRow[], price: number) =>
  rows.filter((row) => row.values.list_price === price).map((row) => row.values.listed_date ?? "").sort().at(-1) || null;

/** Rule 15: believable values that were on screen when a person chose something else. */
const turnedDown = (house: HouseSoFar, decision: Decision, field: BigField) =>
  believableValues(house.rows.filter((row) => decision.rowIds.includes(row.id)), field).filter((value) => value !== decision.value);

/** Rule 6 for small conflicts. In a later file the saved value stays (rule 16). */
function vote(house: HouseSoFar, field: (typeof VOTE_FIELDS)[number], fresh: CleanRow[], fileName: string) {
  const saved = house.values[field];
  const winner = saved ?? mostCommon(house.rows.flatMap((row) => row.values[field] ?? [])).winner;
  setValue(house.values, field, winner === null ? null : String(winner));

  // Older rows only need a new note when this file settles something that was blank.
  const rows = saved === null && winner !== null ? house.rows : fresh;
  for (const row of rows) {
    const from = row.values[field];
    if (from === winner) continue;
    if (from === null) {
      const why = fresh.includes(row) ? "Taken from the other rows for this house" : fillReason(row, fresh, fileName);
      log(house, row.id, field, null, String(winner), "fill", why);
    } else {
      const why = saved !== null ? "A later file differs, so the saved value stays"
        : winner === null ? "The rows are tied, so this is left blank"
        : "Most common value for this house";
      log(house, row.id, field, String(from), winner === null ? null : String(winner), "most_common", why);
    }
  }
}

/** Rule 6 for listing details: the row with the newest listing date wins, from any file. */
function takeNewest(house: HouseSoFar, field: (typeof NEWEST_FIELDS)[number], fresh: CleanRow[], fileName: string) {
  const newestFirst = [...house.rows].sort((a, b) => (b.values.listed_date ?? "").localeCompare(a.values.listed_date ?? ""));
  const source = newestFirst.find((row) => row.values[field] !== null);
  if (!source) return;
  const saved = house.values[field];
  const value = String(source.values[field]);
  setValue(house.values, field, value);

  const isLaterFile = house.rows.length > fresh.length;
  if (isLaterFile && saved === null) log(house, source.id, field, null, value, "fill", `Filled from a later file, ${fileName}`);
  else if (isLaterFile && String(saved) !== value) {
    log(house, source.id, field, String(saved), value, "newest_row", "A later file has a newer listing date");
  }
  for (const row of fresh) {
    if (row.values[field] === null || String(row.values[field]) === value) continue;
    log(house, row.id, field, String(row.values[field]), value, "newest_row", "Taken from the row with the newest listing date");
  }
}

/** People have the last word. */
export function applyDecision(house: HouseSoFar, decision: Decision) {
  const { field, value, action, by, at } = decision;
  const record = (from: string | null, to: string, why: string) =>
    house.changes.push({ houseKey: house.rows[0].houseKey, field, from, to, rule: "person", why, rowId: null, by, at });

  if (field === "house") {
    const reject = action === "reject";
    if (reject === house.rejected) return;
    house.rejected = reject;
    if (reject) record(null, "rejected", "Rejected by a person");
    else record("rejected", "brought back", "Brought back by a person");
  } else if (value && field === "city") {
    // The rows were already read with this city. This only adds the choice to the history.
    record(cityLabel(decision.houseKey.split("|").at(-2)!), value, "Picked by a person");
  } else if (value && field !== "city") {
    const before = house.values[field];
    setValue(house.values, field, value);
    house.decided[field] = decision;
    house.notices = house.notices.filter((notice) => notice.field !== field);
    // Usually a person saw every row. After a city choice joins two houses, some values may still need an answer.
    const unseen = believableValues(house.rows.filter((row) => !decision.rowIds.includes(row.id)), field);
    house.pending = [
      ...house.pending.filter((item) => item.field !== field),
      ...unseen.filter((other) => other !== value && !turnedDown(house, decision, field).includes(other))
        .map((other) => ({ field, value: other, why: `${by} had not seen it.` })),
    ];
    record(before === null ? null : String(before), value,
      action === "edit" ? "Typed in by a person" : String(before) === value ? "Kept by a person" : "Picked by a person");
  }
}

/** The house as people see it: its status, open questions, notes and history. */
export function describeHouse(house: HouseSoFar): House {
  const { rows, values, rejected, changes } = house;
  const { houseKey: key, address, city, state, cityFix } = rows[0];
  const questions = rejected ? [] : openQuestions(house);

  const flags: string[] = [];
  if (cityFix.kind === "unknown") flags.push(`"${city}" is not on the US city list`);
  if (values.zip === null && !questions.some((question) => question.field === "zip" && question.holds)) flags.push("ZIP missing");
  for (const field of VOTE_FIELDS) {
    if (values[field] !== null) continue;
    const { tied } = mostCommon(rows.flatMap((row) => row.values[field] ?? []));
    if (tied.length > 0) flags.push(`${FIELD_NAMES[field]} left blank: rows say ${tied.join(" and ")}`);
    else if (field === "beds" || field === "baths") flags.push(`${FIELD_NAMES[field]} missing`);
  }
  const [badDate] = unreadable(rows, "listed_date");
  if (values.listed_date === null && badDate) flags.push(`Listing date left blank: we could not read "${badDate}" for sure`);
  if (questions.some((question) => !question.holds)) flags.push("Change pending");

  const status = rejected ? "rejected" : questions.some((question) => question.holds) ? "waiting" : "ready";
  return {
    key, address, city, state, values, status, flags, questions, changes,
    notices: house.notices.map((notice) => notice.text),
    rowIds: rows.map((row) => row.id),
  };
}

function openQuestions(house: HouseSoFar): Question[] {
  const { rows, values, pending } = house;
  const { houseKey, city, state, cityFix } = rows[0];
  const questions: Question[] = [];
  const ask = (field: AskField, reason: AskReason, why: string, options: Option[], holds = !house.wasReady, current: string | null = null) =>
    questions.push({ houseKey, field, reason, why, options, holds, current, rowIds: rows.map((row) => row.id) });

  if (cityFix.kind === "unclear") {
    const options = cityFix.choices.map((choice) => ({ value: cityLabel(choice), rowIds: [], sources: [], warnings: [] }));
    ask("city", "unclear_city", `"${city}" could be more than one city.`, options);
  }

  for (const field of ASK_FIELDS) {
    const name = field === "sqft" ? "size" : field === "zip" ? "ZIP" : "price";
    const believable = believableValues(rows, field);
    const doubts = [...new Set(rows.flatMap((row) => row.doubts[field] ?? []))];
    const options = believable.map((value) => toOption(rows, field, value));

    if (values[field] !== null) {
      const current = String(values[field]);
      const waiting = pending.filter((item) => item.field === field);
      const arv = values.arv_estimate;
      if (waiting.length > 0) {
        const news = waiting.map((item) => `A later file says ${show(field, item.value)}. ${item.why}`);
        ask(field, "later_change", news.join(" "), [current, ...waiting.map((item) => item.value)].map((value) => toOption(rows, field, value)), false, current);
      } else if (field === "list_price" && !house.decided[field] && arv !== null && Number(current) > arv) {
        // Rule 9 again: the ARV was missing when we accepted the price, and a later file filled it.
        ask(field, "above_arv", `The price is above the ARV of ${money(arv)}, which came later.`, [toOption(rows, field, current)], false, current);
      }
    } else if (believable.length > 1) {
      ask(field, "disagree", `The rows give ${believable.length} different values.`, options); // rule 8
    } else if (believable.length === 1) {
      ask(field, "above_arv", `The price is above the ARV of ${money(lowestArv(rows))}.`, options); // rule 9
    } else if (doubts.length > 0 && field === "zip") {
      ask(field, "wrong_state", `This ZIP is not in ${state}.`, doubts.map((value) => toOption(rows, field, value, "Belongs to another state")));
    } else if (doubts.length > 0 && field !== "zip") {
      ask(field, "not_believable", `No believable value. The normal range is ${NORMAL_RANGE[field]}.`,
        doubts.map((value) => toOption(rows, field, value, "Outside the normal range")));
    } else if (field !== "zip") {
      const [text] = unreadable(rows, field);
      ask(field, "missing", text ? `No row gives a ${name} we can read for sure. The file says "${text}".` : `No row gives a ${name}.`, []); // rule 7
    }
  }
  return questions;
}

// ---------- Small helpers ----------

function log(house: HouseSoFar, rowId: string, field: Change["field"], from: string | null, to: string | null, rule: RuleId, why: string) {
  house.changes.push({ houseKey: house.rows[0].houseKey, field, from, to, rule, why, rowId, by: null, at: null });
}

function setValue(values: HouseValues, field: HouseField, value: string | null) {
  const isText = ["zip", "property_type", "status", "listed_date"].includes(field);
  Object.assign(values, { [field]: value === null || isText ? value : Number(value) });
}

/** Every different believable value, smallest first. */
const believableValues = (rows: CleanRow[], field: BigField) =>
  [...new Set(rows.flatMap((row) => row.values[field] ?? []))].map(String).sort((a, b) => Number(a) - Number(b));

/** What the file said when we could not use it at all, such as "200k". */
const unreadable = (rows: CleanRow[], field: HouseField) =>
  rows.flatMap((row) => row.fixes.filter((fix) => fix.field === field && fix.to === null).map((fix) => fix.from.trim()));

const lowestArv = (rows: CleanRow[]) => Math.min(...rows.flatMap((row) => row.values.arv_estimate ?? []));

/** One possible answer, with who said it and anything odd about their row. */
function toOption(allRows: CleanRow[], field: BigField, value: string, warning?: string): Option {
  const rows = allRows.filter((row) => String(row.values[field] ?? row.doubts[field]) === value);
  const others = rows.flatMap((row) =>
    Object.entries(row.doubts)
      .filter(([other]) => other !== field)
      .map(([other, bad]) => `The same row has a hard-to-believe ${other === "list_price" ? "price" : other === "sqft" ? "size" : "ZIP"}: ${show(other, bad)}`),
  );
  return {
    value,
    rowIds: rows.map((row) => row.id),
    sources: [...new Set(rows.map((row) => row.source))],
    warnings: [...new Set([...(warning ? [warning] : []), ...others])],
  };
}

function mostCommon<T extends string | number>(values: T[]): { winner: T | null; tied: T[] } {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const top = Math.max(0, ...counts.values());
  const leaders = [...counts].filter(([, count]) => count === top).map(([value]) => value);
  return leaders.length === 1 ? { winner: leaders[0], tied: [] } : { winner: null, tied: leaders };
}
