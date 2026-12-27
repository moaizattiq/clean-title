import Papa from "papaparse";
import { FIELD_NAMES } from "./build-houses";
import type { House } from "./types";

/** Stops a spreadsheet from running a cell that starts like a formula. */
const FORMULA = /^[=+\-@\t\r]/;
const toCsv = (rows: Record<string, unknown>[], columns: string[]) =>
  Papa.unparse(rows, { columns, escapeFormulae: FORMULA }) + "\r\n";

const VALUE_COLUMNS = [
  "zip", "property_type", "beds", "baths", "sqft", "year_built", "lot_sqft", "list_price", "arv_estimate",
  "repair_estimate", "rent_estimate_monthly", "days_listed", "status", "listed_date",
] as const;

/** The clean list: ready houses only. */
export function exportHouses(houses: House[]): string {
  const rows = houses
    .filter((house) => house.status === "ready")
    .map((house) => ({
      address: house.address, city: house.city, state: house.state, ...house.values, notes: house.flags.join("; "),
    }));
  return toCsv(rows, ["address", "city", "state", ...VALUE_COLUMNS, "notes"]);
}

export type RowOrigin = { fileName: string; rowNumber: number };

/** Every change to every house: what, from, to, why, and who. */
export function exportChanges(houses: House[], origins: Map<string, RowOrigin>): string {
  const rows = houses.flatMap((house) =>
    house.changes.map((change) => {
      const origin = change.rowId ? origins.get(change.rowId) : undefined;
      return {
        address: house.address, city: house.city, state: house.state, field: FIELD_NAMES[change.field],
        from: change.from, to: change.to, why: change.why, changed_by: change.by ?? "Rule", changed_at: change.at,
        file: origin?.fileName, file_row: origin?.rowNumber,
      };
    }),
  );
  return toCsv(rows, ["address", "city", "state", "field", "from", "to", "why", "changed_by", "changed_at", "file", "file_row"]);
}
