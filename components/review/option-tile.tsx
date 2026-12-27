import { Icon } from "@/components/icons";
import { count, formatSource, formatValue, joinWords } from "@/lib/format";
import type { AskField } from "@/lib/rules/types";

type Props = {
  field: AskField;
  value: string;
  label?: string;
  doubtful?: boolean;
  sources?: string[];
  rows?: number;
  warnings?: string[];
  checked: boolean;
  onPick: () => void;
};

export function OptionTile({ field, value, label, doubtful = false, sources = [], rows = 0, warnings = [], checked, onPick }: Props) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${checked ? "border-ink outline outline-ink" : doubtful ? "border-line hover:border-edge" : "border-edge hover:border-ink"}`}>
      <input type="radio" name="answer" value={value} checked={checked} onChange={onPick} className={`size-5 shrink-0 ${doubtful ? "mt-0.5" : "mt-1.5"}`} />
      <span className="min-w-0">
        {label && <span className="block text-sm font-semibold">{label}</span>}
        <span className={doubtful ? "font-medium text-muted" : "block text-2xl font-bold tracking-tight"}>
          {doubtful && "The file says "}{formatValue(field, value)}
        </span>
        {sources.length > 0 && (
          <span className="block text-muted">{joinWords(sources.map(formatSource))}{rows > 1 && `, ${count(rows, "row")}`}</span>
        )}
        {warnings.map((warning) => (
          <span key={warning} className="mt-1 flex items-start gap-1.5 text-sm font-medium text-waiting-ink"><Icon name="warning" className="mt-0.5 size-4" /> {warning}</span>
        ))}
      </span>
    </label>
  );
}
