import type { AskField, Field } from "@/lib/rules/types";

export const formatNumber = (value: number) => value.toLocaleString("en-US");
export const formatMoney = (value: number) => `$${formatNumber(value)}`;
export const count = (value: number, one: string, many = `${one}s`) => `${formatNumber(value)} ${value === 1 ? one : many}`;

/** One decimal, and never "100%" while something is still missing. */
export function toPercent(part: number, whole: number): number {
  if (whole === 0) return 0;
  const rounded = Math.round((part / whole) * 1000) / 10;
  return part < whole ? Math.min(rounded, 99.9) : rounded;
}
export const formatPercent = (part: number, whole: number) => `${toPercent(part, whole)}%`;

export const FIELD_LABELS: Record<Field, string> = {
  record_id: "Row number", id: "House number in the file", address: "Address", city: "City", state: "State", zip: "ZIP",
  property_type: "Type", beds: "Beds", baths: "Baths", sqft: "Size", year_built: "Year built", lot_sqft: "Lot size",
  list_price: "Price", arv_estimate: "ARV", repair_estimate: "Repair estimate", rent_estimate_monthly: "Monthly rent estimate",
  days_listed: "Days listed", status: "Listing status", source: "Source", listed_date: "Listing date",
};

export const ASK_NAMES: Record<AskField, string> = { list_price: "price", sqft: "size", zip: "ZIP", city: "city" };

const MONEY = ["list_price", "arv_estimate", "repair_estimate", "rent_estimate_monthly"];
const AREA = ["sqft", "lot_sqft"];

export function formatValue(field: string, value: string | number): string {
  const number = Number(value);
  if (MONEY.includes(field)) return Number.isFinite(number) ? formatMoney(number) : String(value);
  if (AREA.includes(field)) return Number.isFinite(number) ? `${formatNumber(number)} sq ft` : String(value);
  if (field === "listed_date") return formatDay(String(value));
  return String(value);
}

/** A calendar day such as 2026-12-06, which has no time zone. */
const formatDay = (day: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(day)
    ? new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    : day;

/** "County Records" and "LEGACY" read better in a sentence as "County records" and "Legacy". */
export const formatSource = (source: string) => source.charAt(0).toUpperCase() + source.slice(1).toLowerCase();

export const houseHref = (key: string) => `/houses/${encodeURIComponent(key)}`;

export function joinWords(words: string[]): string {
  if (words.length < 2) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}
