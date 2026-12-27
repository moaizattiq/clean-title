"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { FIELD_LABELS, count, joinWords } from "@/lib/format";
import { FIELDS, REQUIRED_FIELDS, type Field } from "@/lib/rules/types";
import { cancelImportAction, confirmColumnsAction } from "@/lib/server/actions";
import type { ColumnCheck } from "@/lib/server/workspace";

const UNUSED = "unused";
type Pick = Field | typeof UNUSED | "";

export function ColumnForm({ id, columns }: { id: string; columns: ColumnCheck[] }) {
  const [picks, setPicks] = useState<Record<string, Pick>>(
    () => Object.fromEntries(columns.map((column) => [column.heading, column.match ?? column.suggestion ?? ""])),
  );
  const [touched, setTouched] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const unknown = columns.filter((column) => !column.match);
  const known = columns.filter((column) => column.match);
  const used = Object.values(picks);
  const missing = REQUIRED_FIELDS.filter((field) => !used.includes(field));
  const isTwice = (heading: string) => picks[heading] !== "" && picks[heading] !== UNUSED && used.filter((pick) => pick === picks[heading]).length > 1;

  function pick(heading: string, value: Pick) {
    setPicks((now) => ({ ...now, [heading]: value }));
    setTouched((now) => [...now, heading]);
    setMessage("");
  }

  function confirm() {
    const open = columns.filter((column) => picks[column.heading] === "");
    const twice = columns.find((column) => isTwice(column.heading));
    if (open.length > 0) return setMessage(`Choose a field for ${joinWords(open.map((column) => `"${column.heading}"`))}, or pick "Don't use this column".`);
    if (twice) return setMessage(`Two columns are set to ${FIELD_LABELS[picks[twice.heading] as Field]}. Keep only one of them.`);
    if (missing.length > 0) return setMessage(`We still need a column for ${joinWords(missing.map((field) => FIELD_LABELS[field].toLowerCase()))}. Without it we cannot tell the houses apart or trust them.`);
    const matches = Object.fromEntries(Object.entries(picks).map(([heading, value]) => [heading, value === UNUSED ? null : (value as Field)]));
    startTransition(async () => setMessage((await confirmColumnsAction(id, matches))?.message ?? ""));
  }

  const row = (column: ColumnCheck) => (
    <ColumnRow key={column.heading} column={column} value={picks[column.heading]} twice={isTwice(column.heading)}
      suggested={!touched.includes(column.heading) && !column.match && column.suggestion !== null} onPick={(value) => pick(column.heading, value)} />
  );

  return (
    <form className="flex flex-col gap-8" onSubmit={(event) => { event.preventDefault(); confirm(); }}>
      <RequiredFields missing={missing} />
      <ul className="border-t border-line">{unknown.map(row)}</ul>
      {known.length > 0 && (
        <details>
          <summary className="link flex min-h-11 w-fit items-center">We already know {count(known.length, "other column")}. Check them</summary>
          <ul className="mt-2 border-t border-line">{known.map(row)}</ul>
        </details>
      )}
      <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:px-0">
        <p role="alert" className="error">{message}</p>
        <div className="flex gap-3">
          <button disabled={pending} className="button flex-1 sm:flex-none">{pending ? "Checking every row" : "Confirm columns"}</button>
          <button type="button" disabled={pending} className="button-plain" onClick={() => startTransition(() => cancelImportAction(id))}>Cancel</button>
        </div>
      </div>
    </form>
  );
}

function RequiredFields({ missing }: { missing: Field[] }) {
  return (
    <div className="rounded-2xl bg-ground p-5 sm:px-7 sm:py-6">
      <h2 className="text-xl sm:text-xl">Every file needs these</h2>
      <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
        {REQUIRED_FIELDS.map((field) => missing.includes(field) ? (
          <li key={field} className="flex items-center gap-1.5 font-semibold text-waiting-ink"><Icon name="warning" /> {FIELD_LABELS[field]}: not matched yet</li>
        ) : (
          <li key={field} className="flex items-center gap-1.5 text-ready"><Icon name="check" /> {FIELD_LABELS[field]}</li>
        ))}
      </ul>
    </div>
  );
}

type RowProps = { column: ColumnCheck; value: Pick; twice: boolean; suggested: boolean; onPick: (value: Pick) => void };

function ColumnRow({ column, value, twice, suggested, onPick }: RowProps) {
  const id = `column-${column.heading}`;
  return (
    <li className="grid gap-x-8 gap-y-3 border-b border-line py-5 md:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <h3 className="text-lg font-semibold break-words">{column.heading}</h3>
        <p className="mt-1 text-sm text-muted">
          {column.samples.length === 0 ? "This column is empty in the first 50 rows." : <>For example {column.samples.map((sample, i) => (
            <span key={sample}>{i > 0 && ", "}<span className="break-words text-ink">{sample}</span></span>
          ))}</>}
        </p>
      </div>
      <div>
        <label htmlFor={id} className="sr-only">Meaning of {column.heading}</label>
        <select id={id} value={value} onChange={(event) => onPick(event.target.value as Pick)} aria-describedby={`${id}-note`} aria-invalid={twice} className="field cursor-pointer">
          <option value="" disabled>Choose a field</option>
          {FIELDS.map((field) => <option key={field} value={field}>{FIELD_LABELS[field]}</option>)}
          <option value={UNUSED}>Don&apos;t use this column</option>
        </select>
        <p id={`${id}-note`} className="mt-1.5 text-sm">
          {twice ? <span className="font-medium text-danger">Another column is set to this too.</span>
            : suggested ? <span className="text-waiting-ink">Suggested by AI. Please check it.</span>
            : value === "" && <span className="text-muted">{column.suggestion === null && "No suggestion for this one. Please pick."}</span>}
        </p>
      </div>
    </li>
  );
}
