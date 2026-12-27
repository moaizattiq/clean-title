import type { ReactNode } from "react";
import { FIELD_LABELS, formatSource, formatValue } from "@/lib/format";
import { matchHeadings } from "@/lib/rules/read-csv";
import type { Change, Field, House, HouseField } from "@/lib/rules/types";
import type { HouseRow } from "@/lib/server/workspace";

export type OriginalRow = HouseRow & { matches: Record<string, Field> };

const LISTED: HouseField[] = [
  "list_price", "sqft", "zip", "beds", "baths", "property_type", "year_built", "lot_sqft", "arv_estimate",
  "repair_estimate", "rent_estimate_monthly", "listed_date", "days_listed", "status",
];

type Props = { house: House; rows: OriginalRow[]; edit: (field: HouseField) => ReactNode };

/** The value in the list next to every original row, so each value can explain itself. */
export function CompareTable({ house, rows, edit }: Props) {
  const cells = rows.map((row) => originalCells(row));
  const extra = [...new Set(cells.flatMap((cell) => cell.others.map(([heading]) => heading)))];
  return (
    <div role="region" aria-label="Values and original rows" tabIndex={0} className="relative -mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full border-separate border-spacing-0 text-left">
        <thead className="align-bottom text-sm">
          <tr>
            <th className="sticky left-0 z-1 min-w-28 border-b border-edge bg-white py-2 pr-3 pl-4 font-medium text-muted sm:min-w-40 sm:pl-0">Field</th>
            <th className="min-w-44 border-b border-edge bg-ground px-4 py-2 text-base font-bold">In your list</th>
            {rows.map((row, i) => (
              <th key={row.id} className="min-w-44 border-b border-edge px-4 py-2 font-medium">
                {formatSource(cells[i].byField.source?.replace(/_/g, " ").trim() || "Unknown source")}
                <span className="block font-normal text-muted">{row.fileName}, row {row.rowNumber}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <FieldRow label="Address" value={house.address} originals={cells.map((cell) => ({ text: cell.byField.address }))} />
          <FieldRow label="City" value={`${house.city}, ${house.state}`} note={explain(house, "city")} originals={cells.map((cell, i) => ({ text: [cell.byField.city, cell.byField.state].filter(Boolean).join(", "), replaced: isReplaced(house, rows[i], "city") }))} />
          {LISTED.map((field) => (
            <FieldRow key={field} label={FIELD_LABELS[field]} value={house.values[field] === null ? null : formatValue(field, house.values[field])}
              note={explain(house, field)} edit={edit(field)} originals={cells.map((cell, i) => ({ text: cell.byField[field], replaced: isReplaced(house, rows[i], field) }))} />
          ))}
          {extra.map((heading) => (
            <FieldRow key={heading} label={heading} value={null} unused originals={cells.map((cell) => ({ text: cell.others.find(([name]) => name === heading)?.[1] }))} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

type RowProps = { label: string; value: string | null; note?: string; edit?: ReactNode; unused?: boolean; originals: { text?: string; replaced?: boolean }[] };

function FieldRow({ label, value, note, edit, unused = false, originals }: RowProps) {
  return (
    <tr className="align-top">
      <th scope="row" className="sticky left-0 z-1 border-b border-line bg-white py-3 pr-3 pl-4 font-medium break-words sm:pl-0">{label}</th>
      <td className="border-b border-line bg-ground px-4 py-3">
        {unused ? <span className="text-sm text-muted">Not used</span> : value === null ? <span className="text-muted">None</span> : <span className="font-bold">{value}</span>}
        {note && <span className="block text-sm text-muted">{note}</span>}
        {edit && <div>{edit}</div>}
      </td>
      {originals.map(({ text, replaced }, i) => (
        <td key={i} className="border-b border-line px-4 py-3 break-words whitespace-pre-wrap">
          {!text?.trim() ? <span className="text-muted">Empty</span>
            : replaced ? <del className="rounded-sm bg-waiting-soft px-1.5 text-waiting-ink"><span className="sr-only">Not used: </span>{text}</del>
            : text}
        </td>
      ))}
    </tr>
  );
}

function originalCells({ raw, matches }: OriginalRow) {
  const known = { ...matchHeadings(Object.keys(raw)), ...matches };
  const byField = Object.fromEntries(Object.entries(raw).flatMap(([heading, text]) => (known[heading] ? [[known[heading], text]] : []))) as Partial<Record<Field, string>>;
  return { byField, others: Object.entries(raw).filter(([heading]) => !known[heading]) };
}

const REPLACES: Change["rule"][] = ["fill", "most_common", "newest_row", "city_typo", "later_price"];

/** True when the list uses another value than the one in this row, not just another style. */
const isReplaced = (house: House, row: OriginalRow, field: Change["field"]) =>
  house.changes.some((change) => change.rowId === row.id && change.field === field && REPLACES.includes(change.rule));

const REASONS: Partial<Record<Change["rule"], string>> = {
  fill: "Filled from another row", most_common: "Most common value", newest_row: "From the newest row",
  later_price: "Updated by a later file", city_typo: "Misspelling fixed", date: "Date style fixed",
};
const STRENGTH: Change["rule"][] = ["person", "later_price", "most_common", "fill", "newest_row", "city_typo", "date"];

/** The strongest reason a value looks the way it does. */
function explain(house: House, field: Change["field"]): string | undefined {
  const own = house.changes.filter((change) => change.field === field);
  const rule = STRENGTH.find((candidate) => own.some((change) => change.rule === candidate));
  if (rule === "person") return `Decided by ${own.findLast((change) => change.rule === "person")!.by}`;
  return rule && REASONS[rule];
}
