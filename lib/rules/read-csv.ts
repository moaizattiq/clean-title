import Papa from "papaparse";
import { FIELDS, REQUIRED_FIELDS, type Field } from "./types";

export const MAX_ROWS = 5_000;
export const MAX_BYTES = 1_000_000;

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

const headingKey = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

/** Reads a CSV file. Rows keep their original headings and text, and nothing is cleaned here. */
export function readCsv(text: string): ReadResult {
  const { data, meta } = Papa.parse<RawRow>(text.replace(/^\uFEFF/, ""), { header: true, skipEmptyLines: "greedy" });
  const headings = meta.fields ?? [];
  const matches = matchHeadings(headings);
  const missing = REQUIRED_FIELDS.filter((field) => !Object.values(matches).includes(field));
  if (data.length === 0) return { ok: false, message: "This file has headings but no rows." };
  if (data.length > MAX_ROWS) {
    return { ok: false, message: `This file has ${data.length} rows. The limit is ${MAX_ROWS}.` };
  }
  const rows = data.map((row) => Object.fromEntries(headings.map((heading) => [heading, row[heading] ?? ""])));
  const unknown = headings.filter((heading) => !(heading in matches));
  return { ok: true, headings, matches, unknown, missing, rows };
}

export function matchHeadings(headings: string[]): ColumnMatches {
  const matches: ColumnMatches = {};
  for (const heading of headings) {
    const field = FIELDS.find((name) => name === headingKey(heading));
    if (field && !Object.values(matches).includes(field)) matches[heading] = field;
  }
  return matches;
}

/** Turns an original row into our field names. */
export const applyMatches = (row: RawRow, matches: ColumnMatches): Partial<Record<Field, string>> =>
  Object.fromEntries(Object.entries(matches).map(([heading, field]) => [field, row[heading] ?? ""]));
