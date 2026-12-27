import Link from "next/link";
import { BeforeAfter } from "@/components/before-after";
import { LocalTime } from "@/components/local-time";
import { ASK_NAMES, FIELD_LABELS, count, formatValue } from "@/lib/format";
import type { Change, Field } from "@/lib/rules/types";
import type { OriginalRow } from "./compare-table";
import type { SavedDecision } from "./load-decisions";

export type TimelineFile = { id: string; fileName: string; acceptedAt: string; rows: OriginalRow[] };
type Props = { files: TimelineFile[]; changes: Change[]; decisions: SavedDecision[]; rowIds: string[] };

/** Every file, rule and person that touched this house, newest first. */
export function Timeline({ files, changes, decisions, rowIds }: Props) {
  const byRow = Map.groupBy(changes.filter((change) => change.rule !== "person"), (change) => change.rowId);
  const entries = [
    ...files.map((file) => ({
      id: file.id, at: file.acceptedAt,
      body: <FileEntry file={file} changes={file.rows.flatMap((row) => byRow.get(row.id) ?? [])} />,
    })),
    ...decisions.map((decision, i) => ({
      id: decision.id, at: decision.createdAt.toISOString(),
      body: (
        <PersonEntry decision={decision} counts={decision.rowIds.every((id) => rowIds.includes(id))}
          before={decisions.slice(0, i).findLast((earlier) => earlier.field === decision.field)?.value ?? null} />
      ),
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <ol className="border-t border-line">
      {entries.map(({ id, at, body }) => (
        <li key={id} className="grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[11rem_1fr]">
          <p className="text-sm text-muted md:pt-0.5"><LocalTime at={at} /></p>
          <div className="min-w-0">{body}</div>
        </li>
      ))}
    </ol>
  );
}

function PersonEntry({ decision, before, counts }: { decision: SavedDecision; before: string | null; counts: boolean }) {
  const { field, action, value, by } = decision;
  const name = <span className="font-semibold">{by}</span>;
  return (
    <>
      {field === "house" || value === null ? (
        <p>{name} {action === "reject" ? "rejected this house" : "brought this house back"}</p>
      ) : (
        <p>
          {name} {before === null ? `${action === "edit" ? "typed" : "picked"} the ${ASK_NAMES[field]}:` : `changed the ${ASK_NAMES[field]}:`}{" "}
          {before === null ? <span className="font-semibold">{formatValue(field, value)}</span> : <BeforeAfter from={formatValue(field, before)} to={formatValue(field, value)} />}
        </p>
      )}
      {!counts && <p className="text-sm text-muted">This no longer counts, because a file it was based on was undone.</p>}
    </>
  );
}

function FileEntry({ file, changes }: { file: TimelineFile; changes: Change[] }) {
  return (
    <>
      <p>
        <Link href={`/imports/${file.id}`} className="link break-words">{file.fileName}</Link> was accepted, with {count(file.rows.length, "row")} for this house
      </p>
      {changes.length > 0 && (
        <ul className="mt-2 flex flex-col gap-2">
          {changes.map((change, i) => (
            <li key={i} className="grid items-baseline gap-x-4 sm:grid-cols-[7rem_1fr] lg:grid-cols-[7rem_1fr_1fr]">
              <span className="text-sm font-medium">{FIELD_LABELS[change.field as Field]}</span>
              <Values change={change} />
              <span className="text-sm text-muted sm:col-start-2 lg:col-start-auto">{change.why}, row {file.rows.find((row) => row.id === change.rowId)?.rowNumber}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Values({ change }: { change: Change }) {
  const raw = change.rule === "format" || change.rule === "date";
  return (
    <BeforeAfter from={change.from === null ? null : raw ? change.from : formatValue(change.field, change.from)}
      to={change.to === null ? null : formatValue(change.field, change.to)} />
  );
}
