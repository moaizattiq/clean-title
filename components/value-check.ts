import { ASK_NAMES, formatValue } from "@/lib/format";
import type { AskField } from "@/lib/rules/types";
import type { Ranges } from "./review/types";

/** Reads "$144,000" as 144000. Returns the text itself when it is not a number. */
const tidy = (typed: string) => typed.replace(/[$,\s]|sq\s?ft/gi, "");

export const toAnswer = (field: AskField, typed: string) => (field === "city" ? typed : tidy(typed));

export function rangeWarning(field: AskField, value: string, ranges: Ranges): string {
  const range = ranges[field];
  const number = Number(value);
  if (!range || !value || !Number.isFinite(number) || (number >= range.low && number <= range.high)) return "";
  return `${formatValue(field, value)} is outside the normal ${ASK_NAMES[field]} range of ${formatValue(field, range.low)} to ${formatValue(field, range.high)}. Use it only if you are sure.`;
}
