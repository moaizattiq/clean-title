/** Every column we understand. The names match New Western's sample file. */
export const FIELDS = [
  "record_id", "id", "address", "city", "state", "zip", "property_type", "beds", "baths", "sqft",
  "year_built", "lot_sqft", "list_price", "arv_estimate", "repair_estimate", "rent_estimate_monthly",
  "days_listed", "status", "source", "listed_date",
] as const;
export type Field = (typeof FIELDS)[number];

/** A house cannot be identified or trusted without these columns. */
export const REQUIRED_FIELDS: Field[] = ["address", "city", "state", "list_price", "sqft"];

/** One row exactly as it arrived, with its headings already matched to our fields. */
export type SourceRow = {
  id: string;
  rowNumber: number;
  values: Partial<Record<Field, string>>;
  /** True when the row had more values than headings, so its columns may have shifted. */
  broken?: boolean;
};

export type ImportInput = { id: string; fileName: string; rows: SourceRow[] };

/** The facts we keep about one house. The address, city and state are its identity. */
export type HouseValues = {
  zip: string | null;
  property_type: string | null;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  year_built: number | null;
  lot_sqft: number | null;
  list_price: number | null;
  arv_estimate: number | null;
  repair_estimate: number | null;
  rent_estimate_monthly: number | null;
  days_listed: number | null;
  status: string | null;
  listed_date: string | null;
};
export type HouseField = keyof HouseValues;

export type RuleId =
  | "format" // rule 2
  | "city_typo" // rule 3
  | "date" // rule 4
  | "fill" // rule 5
  | "most_common" // rule 6
  | "newest_row" // rule 6, listing details
  | "later_price" // rule 13
  | "person";

/** One entry in a house's history: what changed, from what, to what, and why. */
export type Change = {
  houseKey: string;
  field: HouseField | "address" | "city" | "state" | "house";
  from: string | null;
  to: string | null;
  rule: RuleId;
  why: string;
  rowId: string | null;
  by: string | null;
  at: string | null;
};

export type AskField = "list_price" | "sqft" | "zip" | "city";
export type AskReason =
  | "missing" // rule 7: nothing there
  | "not_believable" // rule 7: outside the normal range
  | "disagree" // rule 8
  | "above_arv" // rule 9
  | "wrong_state" // rule 10
  | "unclear_city" // rule 3
  | "later_change"; // rule 14

export type Option = { value: string; rowIds: string[]; sources: string[]; warnings: string[] };

/** Something only a person can decide. */
export type Question = {
  houseKey: string;
  field: AskField;
  reason: AskReason;
  why: string;
  options: Option[];
  /** True when the house is held back. False when an older trusted value is still exported meanwhile (rule 14). */
  holds: boolean;
  /** The trusted value that stays in use until a person decides, if there is one. */
  current: string | null;
  /** The rows on screen when the question was asked. A decision only counts while they are active. */
  rowIds: string[];
};

export type Decision = {
  id: string;
  houseKey: string;
  field: AskField | "house";
  /** On `house`, "reject" takes the house out and "approve" brings it back. */
  action: "approve" | "edit" | "reject";
  value: string | null;
  rowIds: string[];
  by: string;
  at: string;
};

export type House = {
  key: string;
  address: string;
  city: string;
  state: string;
  values: HouseValues;
  /** "ready" houses are exported, even with an open question that does not hold them. */
  status: "ready" | "waiting" | "rejected";
  /** Gaps that do not hold the house back, in plain words. */
  flags: string[];
  /** Things a person should know but does not need to answer (rule 15). */
  notices: string[];
  questions: Question[];
  rowIds: string[];
  changes: Change[];
};

export type RejectedRow = { rowId: string; rowNumber: number; reason: string };

export type FieldCount = { badRows: number; filledRows: number; housesLeft: number };
export type CoreField = "list_price" | "sqft" | "zip" | "beds" | "baths";

export type Stats = {
  rows: number;
  houses: number;
  ready: number;
  waiting: number;
  rejected: number;
  /** Ready houses that also have price, size, ZIP, beds and baths. */
  complete: number;
  joinedRows: number;
  fields: Record<CoreField, FieldCount>;
  formatFixes: Record<string, number>;
  sources: { source: string; rows: number; problemRows: number }[];
};

/** How one source did in this file, next to the last accepted file that had it. */
export type SourceTrend = {
  source: string;
  rows: number;
  problemRows: number;
  previous: { rows: number; problemRows: number } | null;
};

/** What accepting a file would do to the saved list. */
export type FileEffect = {
  newHouses: number;
  updatedHouses: number;
  /** Houses that start waiting because of this file. */
  nowWaiting: number;
  /** Houses that were waiting and that this file answers. */
  answered: number;
  /** New questions about houses that were already in the list. */
  newQuestions: number;
  notices: string[];
};

export type Result = { houses: House[]; rejectedRows: RejectedRow[]; stats: Stats };
