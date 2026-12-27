import { FIELD_LABELS } from "@/lib/format";
import type { CoreField, Stats } from "@/lib/rules/types";

export function FieldTable({ fields }: { fields: Stats["fields"] }) {
  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-edge align-bottom text-sm text-muted">
          <th className="py-2 pr-2 font-medium">Field</th>
          <th className="px-2 text-right font-medium">Bad or missing rows</th>
          <th className="px-2 text-right font-medium">Filled from another row</th>
          <th className="pl-2 text-right font-medium">Houses still without it</th>
        </tr>
      </thead>
      <tbody>
        {(Object.keys(fields) as CoreField[]).map((field) => (
          <tr key={field} className="border-b border-line">
            <th scope="row" className="py-3 font-semibold">{FIELD_LABELS[field]}</th>
            <td className="px-2 text-right">{fields[field].badRows}</td>
            <td className="px-2 text-right">{fields[field].filledRows}</td>
            <td className="pl-2 text-right font-semibold">{fields[field].housesLeft}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
