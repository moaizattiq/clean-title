import type { Field, ImportInput } from "@/lib/rules/types";

const BASE: Partial<Record<Field, string>> = {
  address: "10 Oak St", city: "Dallas", state: "TX", zip: "75201", property_type: "Single Family",
  beds: "3", baths: "2", sqft: "1500", year_built: "1990", lot_sqft: "6000", list_price: "200000",
  arv_estimate: "300000", repair_estimate: "30000", rent_estimate_monthly: "1800", days_listed: "5",
  status: "Active", source: "Partner Feed", listed_date: "2026-05-01",
};

/** Builds a small file. Each row starts as a good house and changes only the fields given. */
export function file(rows: Partial<Record<Field, string>>[], id = "import-1"): ImportInput {
  return {
    id,
    fileName: `${id}.csv`,
    rows: rows.map((row, i) => ({ id: `${id}:${i + 1}`, rowNumber: i + 1, values: { ...BASE, ...row } })),
  };
}
