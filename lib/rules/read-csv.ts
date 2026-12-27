import Papa from "papaparse";
import { FIELDS, REQUIRED_FIELDS, type Field } from "./types";

export const MAX_ROWS = 5_000;
export const MAX_BYTES = 1_000_000;
const MAX_COLUMNS = 100;

/** Which of our fields each heading in the file stands for. */
export type ColumnMatches = Record<string, Field>;
export type RawRow = Record<string, string>;

export type ReadResult =
  | {
      ok: true;
      headings: string[];
      matches: ColumnMatches;
      /** Headings we could not match. A person checks these before the file is read. */
      unknown: string[];
      /** Fields the file must have that nothing matches yet. */
      missing: Field[];
      rows: RawRow[];
    }
  | { ok: false; message: string };

/** Other names people use for our fields. Words with two meanings, such as "size" or "date", are left out on purpose. */
const NICKNAMES: Partial<Record<Field, string[]>> = {
  address: ["street_address", "property_address", "full_address", "site_address", "street"],
  city: ["city_name", "property_city"],
  state: ["state_code", "property_state"],
  zip: ["zip_code", "zipcode", "postal_code", "postcode", "property_zip"],
  property_type: ["home_type", "type_of_property", "prop_type"],
  beds: ["bedrooms", "bedroom", "bed", "br", "bd", "num_beds", "bed_count"],
  baths: ["bathrooms", "bathroom", "bath", "ba", "num_baths", "bath_count"],
  sqft: ["square_feet", "square_footage", "sq_ft", "living_area", "living_area_sqft", "living_sqft", "building_sqft"],
  year_built: ["yr_built", "built", "construction_year"],
  lot_sqft: ["lot_sq_ft", "lot_size_sqft", "lot_square_feet"],
  list_price: ["price", "asking_price", "listing_price", "listed_price", "ask_price"],
  arv_estimate: ["arv", "after_repair_value", "estimated_arv"],
  repair_estimate: ["repairs", "repair_cost", "estimated_repairs", "rehab_cost", "rehab_estimate"],
  rent_estimate_monthly: ["rent", "monthly_rent", "rent_estimate", "estimated_rent"],
  days_listed: ["days_on_market", "dom"],
  status: ["listing_status"],
  source: ["data_source", "lead_source"],
  listed_date: ["listing_date", "list_date", "date_listed"],
};

const headingKey = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

/** Exact names go first. A nickname counts only if its field is still free and no other heading wants it. */
export function matchHeadings(headings: string[]): ColumnMatches {
  const matches: ColumnMatches = {};
  for (const field of FIELDS) {
    const exact = headings.find((heading) => headingKey(heading) === field);
    const similar = headings.filter((heading) => NICKNAMES[field]?.includes(headingKey(heading)));
    if (exact !== undefined) matches[exact] = field;
    else if (similar.length === 1) matches[similar[0]] = field;
  }
  return matches;
}

/** The separator that splits the first line into the most pieces. A comma wins a tie. */
function findSeparator(text: string): string {
  const firstLine = text.trimStart().split(/[\r\n]/)[0];
  const pieces = (separator: string) => firstLine.split(separator).length;
  return [",", ";", "\t", "|"].reduce((best, next) => (pieces(next) > pieces(best) ? next : best));
}

/** Where a row keeps the values it had beyond the last heading. */
const EXTRA = "(extra values)";
/** Extra values mean the columns have shifted, often because of a price like 144,000 without quotes. */
export const isBroken = (row: RawRow) => Object.hasOwn(row, EXTRA);

/** Reads a CSV file. Rows keep their original headings and text, and nothing is cleaned here. */
export function readCsv(original: string): ReadResult {
  const stop = (message: string): ReadResult => ({ ok: false, message });
  const text = original.replace(/^\uFEFF/, "");
  if (text.trim() === "") return stop("This file is empty.");

  const { data, meta, errors } = Papa.parse<RawRow>(text, {
    header: true, skipEmptyLines: "greedy", delimiter: findSeparator(text),
  });
  const badQuote = errors.find((error) => error.type === "Quotes");
  if (badQuote) {
    // Here Papa Parse counts the heading line as row 0.
    return stop(`${badQuote.row ? `Row ${badQuote.row}` : "The heading line"} has a quote mark that is not closed properly. Please fix it and try again.`);
  }
  if (data.length === 0) return stop("This file has headings but no rows.");
  if (data.length > MAX_ROWS) return stop(`This file has ${data.length} rows. The limit is ${MAX_ROWS}.`);

  if ((meta.fields ?? []).length > MAX_COLUMNS) return stop(`This file has more than ${MAX_COLUMNS} columns.`);

  const cell = (row: RawRow, heading: string) => (Object.hasOwn(row, heading) ? row[heading] : "");
  // A comma at the end of every line makes a last column with no name and no values. It is dropped.
  const headings = (meta.fields ?? []).filter((heading) => heading.trim() !== "" || data.some((row) => cell(row, heading).trim() !== ""));
  const extraValues = (row: RawRow) => (row as unknown as { __parsed_extra?: string[] }).__parsed_extra ?? [];
  // Some programs end every row with a comma. That is harmless, unlike extra values in only some rows.
  const endsWithComma = data.every((row) => extraValues(row).length === 1 && extraValues(row)[0].trim() === "");
  const rows = data.map((row) => {
    const extra = extraValues(row);
    const cells = headings.map((heading) => [heading, cell(row, heading)]);
    return Object.fromEntries(extra.length > 0 && !endsWithComma ? [...cells, [EXTRA, extra.join(",")]] : cells);
  });
  const matches = matchHeadings(headings);
  const unknown = headings.filter((heading) => !Object.hasOwn(matches, heading));
  const missing = REQUIRED_FIELDS.filter((field) => !Object.values(matches).includes(field));
  return { ok: true, headings, matches, unknown, missing, rows };
}

/** Turns an original row into our field names. */
export const applyMatches = (row: RawRow, matches: ColumnMatches): Partial<Record<Field, string>> =>
  Object.fromEntries(Object.entries(matches).map(([heading, field]) => [field, row[heading] ?? ""]));
