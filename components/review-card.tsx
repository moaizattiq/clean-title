"use client";

import { useState, useTransition } from "react";
import { decideAction } from "@/lib/server/actions";
import { formatValue } from "@/lib/format";
import type { House } from "@/lib/rules/types";

type Props = { house: House; onSkip: () => void };

export function ReviewCard({ house, onSkip }: Props) {
  const [question] = house.questions;
  const [message, setMessage] = useState("");
  const [typed, setTyped] = useState("");
  const [pending, startTransition] = useTransition();
  // A value we do not believe can still be used, but it should not look like the suggested answer.
  const doubtful = question.reason === "not_believable" || question.reason === "wrong_state";
  const target = { houseKey: house.key, rowIds: house.rowIds };

  const send = (input: Parameters<typeof decideAction>[0]) =>
    startTransition(async () => setMessage((await decideAction(input))?.message ?? ""));

  return (
    <section aria-labelledby="house" className="card flex flex-col gap-4">
      <div>
        <h2 id="house" className="text-xl font-semibold">{house.address}</h2>
        <p className="text-muted">{house.city}, {house.state} {house.values.zip}</p>
      </div>
      <p>{question.why}</p>

      {question.options.map((option) => (
        <div key={option.value} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div>
            <p className="text-lg font-semibold tabular-nums">{formatValue(question.field, option.value)}</p>
            {option.sources.length > 0 && <p className="text-sm text-muted">From {option.sources.join(", ")}</p>}
            {option.warnings.map((warning) => <p key={warning} className="text-sm text-danger">{warning}</p>)}
          </div>
          <button disabled={pending} className={doubtful ? "button-plain" : "button"}
            onClick={() => send({ ...target, action: "approve", field: question.field, value: option.value })}>
            {doubtful ? "Use anyway" : `Use ${formatValue(question.field, option.value)}`}
          </button>
        </div>
      ))}

      {question.field !== "city" && (
        <form className="flex flex-wrap items-end gap-3 border-t border-line pt-3"
          onSubmit={(event) => { event.preventDefault(); send({ ...target, action: "edit", field: question.field, value: typed }); }}>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Type another value
            <input value={typed} onChange={(event) => setTyped(event.target.value)} inputMode="numeric" className="field" />
          </label>
          <button disabled={pending} className="button-plain">Save value</button>
        </form>
      )}

      <div className="flex gap-3 border-t border-line pt-3">
        <button disabled={pending} className="button-plain" onClick={() => send({ ...target, action: "reject" })}>Reject house</button>
        <button disabled={pending} className="button-plain" onClick={onSkip}>Skip for now</button>
      </div>
      <p role="alert" className="text-sm text-danger">{message}</p>
    </section>
  );
}
