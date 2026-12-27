import { PRICE_RANGE, SIZE_RANGE } from "./clean";
import type { Change } from "./types";

export const FIELD_NAMES: Record<Change["field"], string> = {
  list_price: "Price", sqft: "Size", zip: "ZIP", beds: "Beds", baths: "Baths", property_type: "Type",
  year_built: "Year built", lot_sqft: "Lot size", arv_estimate: "ARV", repair_estimate: "Repair estimate",
  rent_estimate_monthly: "Rent estimate", days_listed: "Days listed", status: "Status", listed_date: "Listing date",
  address: "Address", city: "City", state: "State", house: "House",
};

export const money = (value: number) => `$${value.toLocaleString("en-US")}`;
const size = (value: number) => `${value.toLocaleString("en-US")} sq ft`;

/** A value the way a person would write it. */
export const show = (field: string, value: string) =>
  field === "list_price" ? money(Number(value)) : field === "sqft" ? size(Number(value)) : value;

export const NORMAL_RANGE = {
  list_price: `${money(PRICE_RANGE.low)} to ${money(PRICE_RANGE.high)}`,
  sqft: `${SIZE_RANGE.low} to ${size(SIZE_RANGE.high)}`,
};
