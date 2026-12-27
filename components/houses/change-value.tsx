"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import type { Ranges } from "@/components/review/types";
import { rangeWarning, toAnswer } from "@/components/value-check";
import { ASK_NAMES } from "@/lib/format";
import { decideAction } from "@/lib/server/actions";

type Props = { houseKey: string; rowIds: string[]; field: "list_price" | "sqft" | "zip"; value: string; ranges: Ranges };

/** Lets a person replace a value, or an earlier decision, on the house page. */
export function ChangeValue({ houseKey, rowIds, field, value, ranges }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(value);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const name = ASK_NAMES[field];
  const answer = toAnswer(field, typed);
  const warning = rangeWarning(field, answer, ranges);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }

  const save = () => startTransition(async () => {
    if (!answer) return setMessage(`Type the ${name} first.`);
    const problem = await decideAction({ action: "edit", houseKey, rowIds, field, value: answer });
    setMessage(problem?.message ?? "");
    if (!problem) close();
  });

  if (!open) {
    return (
      <button ref={opener} type="button" className="link min-h-11 cursor-pointer text-sm"
        onClick={() => { setTyped(value); setMessage(""); setOpen(true); requestAnimationFrame(() => input.current?.select()); }}>
        Change<span className="sr-only"> the {name}</span>
      </button>
    );
  }
  return (
    <form className="mt-2 flex max-w-60 flex-col gap-2" onSubmit={(event) => { event.preventDefault(); save(); }}
      onKeyDown={(event) => { if (event.key === "Escape") close(); }}>
      <label htmlFor={id} className="text-sm font-medium">New {name}</label>
      <input ref={input} id={id} inputMode="numeric" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)}
        aria-describedby={`${id}-note`} className="field" />
      <p id={`${id}-note`} role="status" className="flex gap-1.5 text-sm font-medium text-waiting-ink empty:hidden">
        {warning && <><Icon name="warning" className="size-4" /> {warning}</>}
      </p>
      <p role="alert" className="error">{message}</p>
      <div className="flex flex-wrap gap-2 whitespace-nowrap">
        <button disabled={pending} className="button px-4">{pending ? "Saving" : warning ? "Save anyway" : "Save"}</button>
        <button type="button" className="button-plain px-4" onClick={close}>Cancel</button>
      </div>
    </form>
  );
}
