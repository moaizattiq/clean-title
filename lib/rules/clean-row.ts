import {
  PRICE_RANGE, SIZE_RANGE, addressKey, addressLabel, cityLabel, cleanCity, cleanDate, cleanNumber, cleanState,
  cleanText, cleanZip, fixCity, isBetween, isBlank, isUsableAddress, splitFullAddress, type CityFix, type DateOrder,
} from "./clean";
import type { Change, Field, HouseField, HouseValues, RejectedRow, RuleId, SourceRow } from "./types";

type RowFix = { field: Change["field"]; from: string; to: string | null; rule: RuleId; why: string };

/** One row after cleaning. `doubts` holds values we read but do not believe. */
export type CleanRow = {
  id: string;
  source: string;
  address: string;
  city: string;
  cityFix: CityFix;
  state: string;
  houseKey: string;
  values: HouseValues;
  doubts: Partial<Record<"list_price" | "sqft" | "zip", string>>;
  /** What cleaning changed. `to` is null when we could not use what the file said. */
  fixes: RowFix[];
};

const NUMBER_FIELDS = [
  "beds", "baths", "year_built", "lot_sqft", "arv_estimate", "repair_estimate", "rent_estimate_monthly", "days_listed",
] as const;

export const houseKeyOf = (address: string, city: string, state: string) => `${addressKey(address)}|${city}|${state}`;

/** What we know about the file a row came from, and the cities people have picked, by house key. */
export type RowContext = {
  dateOrders: Record<string, DateOrder>;
  knownCities: Map<string, Set<string>>;
  pickedCities: Map<string, { city: string; rowIds: string[] }>;
};

/** When city, state and ZIP are all blank, they may be typed at the end of the address. */
export function withFullAddressSplit(row: SourceRow): SourceRow {
  const { address = "", city = "", state = "", zip = "" } = row.values;
  const parts = [city, state, zip].every(isBlank) ? splitFullAddress(address) : null;
  return parts ? { ...row, values: { ...row.values, ...parts } } : row;
}

/** Cleans one row on its own (rules 2, 3, 4, 7, 10 and 12). */
export function cleanRow(original: SourceRow, { dateOrders, knownCities, pickedCities }: RowContext): CleanRow | RejectedRow {
  const row = withFullAddressSplit(original);
  const wasSplit = row !== original;
  const raw = (field: Field) => (row.values[field] ?? "").trim();
  const reject = (reason: string) => ({ rowId: row.id, rowNumber: row.rowNumber, reason });

  if (row.broken) return reject('This row has more values than the file has headings. Look for a comma that needs quotes, as in "144,000"');
  // Rule 12: without these we cannot tell which house it is.
  if (!isUsableAddress(raw("address"))) return reject("No usable street address");
  const state = cleanState(raw("state"));
  if (!state) return reject("No usable state");
  const cityText = cleanCity(raw("city"));
  if (!cityText) return reject("No usable city");

  const fixes: RowFix[] = [];
  // `from` is the untouched original, so even removed spaces show up in the history.
  const fix = (field: HouseField | "address" | "city" | "state", to: string, rule: RuleId, why: string) => {
    const from = original.values[field] ?? "";
    const isFromAddress = wasSplit && ["address", "city", "state", "zip"].includes(field);
    if (from !== to) fixes.push({ field, from, to, rule, why: isFromAddress ? `Split from the full address. ${why}` : why });
  };
  const leaveOut = (field: HouseField, rule: RuleId, why: string) => {
    if (!isBlank(raw(field))) fixes.push({ field, from: row.values[field]!, to: null, rule, why });
  };

  const address = addressLabel(raw("address"));
  fix("address", address, "format", "Same address, written our usual way");
  fix("state", state, "format", "Same state, written as a 2-letter code");

  // Rule 3. A person's pick wins for the rows they saw, and for any row we cannot fix alone.
  const ownFix = fixCity(cityText, state, knownCities.get(state) ?? new Set());
  const picked = pickedCities.get(houseKeyOf(address, cityText, state));
  const usePicked = picked && (picked.rowIds.includes(row.id) || ownFix.kind !== "fixed");
  const cityFix: CityFix = usePicked ? { kind: "ok", city: picked.city } : ownFix;
  const city = cityFix.city;
  if (cityFix.kind === "fixed") {
    fix("city", cityLabel(city), "city_typo", "Not a real city, and one letter off from only one city we know");
  } else {
    fix("city", cityLabel(cityText), "format", "Same city, written our usual way");
  }

  const number = (field: HouseField) => {
    const value = cleanNumber(raw(field));
    if (value === null || value < 0) {
      leaveOut(field, "format", "Not a number we can read for sure, so it counts as missing");
      return null;
    }
    if (Number.isNaN(Number(raw(field))) || row.values[field] !== raw(field)) {
      fix(field, String(value), "format", "Same number, written as plain digits");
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
  if (zip.kind === "ok") fix("zip", zip.zip, "format", "Same ZIP, cut to 5 digits");
  if (zip.kind === "missing") leaveOut("zip", "format", "Not a 5-digit ZIP, so it counts as missing");

  const listedDate = cleanDate(raw("listed_date"), dateOrders);
  if (listedDate) {
    const yearFirst = /^\d{4}/.test(raw("listed_date"));
    fix("listed_date", listedDate, "date",
      yearFirst ? "Same date, written year-month-day" : "Day and month order worked out from the dates in this file");
  } else {
    leaveOut("listed_date", "date", "Not a real date, or the file does not show if the day or the month comes first");
  }

  const numbers = Object.fromEntries(NUMBER_FIELDS.map((field) => [field, number(field)])) as
    Record<(typeof NUMBER_FIELDS)[number], number | null>;

  return {
    id: row.id,
    source: cleanText(raw("source").replace(/[_-]/g, " ")) ?? "Unknown",
    address,
    city: cityLabel(city),
    cityFix,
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
