import Papa from "papaparse";
import { FIELDS, REQUIRED_FIELDS, type Field } from "./types";

export const MAX_ROWS = 5_000;
export const MAX_BYTES = 1_000_000;

export type ReadResult =
  | { ok: true; rows: Partial<Record<Field, string>>[] }
  | { ok: false; message: string };

const headingKey = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

/** Reads a CSV file into rows that use our field names. Nothing is cleaned here. */
export function readCsv(text: string): ReadResult {
  const { data, meta } = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: headingKey,
  });
  const headings = meta.fields ?? [];
  const missing = REQUIRED_FIELDS.filter((field) => !headings.includes(field));
  if (missing.length > 0) {
    return { ok: false, message: `This file is missing these columns: ${missing.join(", ")}.` };
  }
  if (data.length === 0) return { ok: false, message: "This file has headings but no rows." };
  if (data.length > MAX_ROWS) {
    return { ok: false, message: `This file has ${data.length} rows. The limit is ${MAX_ROWS}.` };
  }

  const known = FIELDS.filter((field) => headings.includes(field));
  const rows = data.map((row) => Object.fromEntries(known.map((field) => [field, row[field] ?? ""])));
  return { ok: true, rows };
}
