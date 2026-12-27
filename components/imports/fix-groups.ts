import { FIELD_LABELS, count, formatValue } from "@/lib/format";
import type { Change, Field, House } from "@/lib/rules/types";

export type Fix = { field: string; address: string; from: string | null; to: string | null };
export type FixGroup = { title: string; why: string; count: number; examples: Fix[] };

const EXAMPLES = 30;

const isUnusable = ({ rule, to }: Change) => to === null && (rule === "format" || rule === "date");

const GROUPS: { title: string; why: string; has: (change: Change) => boolean }[] = [
  { title: "Missing or wrong values replaced", why: "Another row for the same house had the answer, and no row disagreed.", has: ({ rule }) => rule === "fill" },
  { title: "Rows that disagreed on small things", why: "The most common value wins. A tie is left blank.", has: ({ rule }) => rule === "most_common" },
  { title: "Prices from a later file", why: "A newer listing within 20% of the first accepted price.", has: ({ rule }) => rule === "later_price" },
  { title: "Values we could not use", why: "Not clear enough to be sure, so they count as missing.", has: isUnusable },
  { title: "Misspelled cities", why: "Not a real city, and one letter away from only one city we know.", has: ({ rule }) => rule === "city_typo" },
  { title: "Cities written differently", why: "Capitals and extra spaces only. The city is the same.", has: ({ rule, field }) => rule === "format" && field === "city" },
  { title: "Addresses written differently", why: "The same street in one style, so repeated houses can be found.", has: ({ rule, field }) => rule === "format" && (field === "address" || field === "state") },
  { title: "Numbers written as text", why: "The dollar signs, commas and units are gone. The number is the same.", has: (change) => change.rule === "format" && !["address", "city", "state", "zip"].includes(change.field) && !isUnusable(change) },
  { title: "ZIP codes shortened", why: "The four extra digits are not needed.", has: (change) => change.rule === "format" && change.field === "zip" && !isUnusable(change) },
  { title: "Dates put in one style", why: "Day or month first is learned from the other dates in the same file.", has: (change) => change.rule === "date" && !isUnusable(change) },
  { title: "Older listing details", why: "Date, days listed and status come from the row with the newest listing date.", has: ({ rule }) => rule === "newest_row" },
];

export function groupFixes(houses: House[]): FixGroup[] {
  const changes = houses.flatMap((house) => house.changes.map((change) => ({ ...change, address: house.address })));
  return GROUPS.flatMap(({ title, why, has }) => {
    const own = changes.filter(has);
    return own.length === 0 ? [] : { title, why, count: own.length, examples: pickExamples(own) };
  });
}

/** One example of each different fix, with new fields and new houses first, so they do not all look the same. */
function pickExamples(changes: (Change & { address: string })[]): Fix[] {
  const different = [...new Map(changes.map((change) => [`${change.field}:${change.from}:${change.to}`, change])).values()];
  const seen = new Map<string, number>();
  const turnOf = (name: string) => {
    const turn = seen.get(name) ?? 0;
    seen.set(name, turn + 1);
    return turn;
  };
  return different
    .map((change) => ({ change, turn: turnOf(change.field) + turnOf(change.address) * 3 + (change.from === null ? 2 : 0) }))
    .sort((a, b) => a.turn - b.turn)
    .slice(0, EXAMPLES)
    .map(({ change }) => {
      const asWritten = change.rule === "format" || change.rule === "date";
      return {
        field: FIELD_LABELS[change.field as Field],
        address: change.address,
        from: change.from === null || asWritten ? change.from : formatValue(change.field, change.from),
        to: change.to === null ? null : formatValue(change.field, change.to),
      };
    });
}

export const fixCount = (groups: FixGroup[]) => count(groups.reduce((sum, group) => sum + group.count, 0), "change");
