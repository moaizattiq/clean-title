"use client";

import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { questionTitle } from "@/components/describe";
import { Icon } from "@/components/icons";
import { rangeWarning, toAnswer } from "@/components/value-check";
import { ASK_NAMES, formatValue } from "@/lib/format";
import { decideAction } from "@/lib/server/actions";
import { HouseFacts } from "./house-facts";
import { OptionTile } from "./option-tile";
import { isDoubtful, type Ranges, type ReviewHouse } from "./types";

type Props = {
  house: ReviewHouse;
  ranges: Ranges;
  canSkip: boolean;
  onSkip: () => void;
  /** `to` is null when the house was rejected. */
  onSaved: (from: string | null, to: string | null) => void;
  /** False for the first house, which is already there when the page opens. */
  moved: boolean;
};

const TYPED = "typed";

export function ReviewCard({ house, ranges, canSkip, onSkip, onSaved, moved }: Props) {
  const [question] = house.questions;
  const { field, current } = question;
  const name = ASK_NAMES[field];
  const doubtful = isDoubtful(question);
  const canType = field !== "city";
  // With nothing believable to pick, typing the value is the only sensible answer.
  const [picked, setPicked] = useState(question.options.length === 0 || doubtful ? TYPED : "");
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (moved) scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [moved]);

  const options = question.options.filter((option) => option.value !== current);
  const answer = picked === TYPED ? toAnswer(field, typed) : picked;
  const warning = rangeWarning(field, answer, ranges);
  const shown = answer && (Number.isFinite(Number(answer)) || !canType) ? formatValue(field, answer) : "";
  const save = !shown ? `Save ${name}` : answer === current ? `Keep ${shown}` : `Use ${shown}${warning || (doubtful && picked !== TYPED) ? " anyway" : ""}`;

  const target = { houseKey: house.key, rowIds: house.rowIds };
  const send = (decision: Parameters<typeof decideAction>[0], from: string | null, to: string | null) =>
    startTransition(async () => {
      const problem = await decideAction(decision);
      if (problem) return setMessage(problem.message);
      onSaved(from, to);
    });

  function submit() {
    if (!answer) {
      if (picked === TYPED) input.current?.focus();
      return setMessage(picked === TYPED ? `Type the ${name} first.` : `Pick a ${name} first.`);
    }
    const others = [current, ...options.map((option) => option.value)].filter((value) => value !== null && value !== answer) as string[];
    send({ ...target, action: picked === TYPED ? "edit" : "approve", field, value: answer }, others.map((value) => formatValue(field, value)).join(", ") || null, shown || answer);
  }

  function choose(value: string) {
    setPicked(value);
    setMessage("");
    if (value === TYPED) input.current?.focus();
  }

  // Number keys only pick values we believe.
  const choices = doubtful ? [] : [...(current ? [current] : []), ...options.map((option) => option.value)];

  function onKeyDown(event: KeyboardEvent) {
    if (event.target instanceof HTMLInputElement && event.target.type === "text") return;
    if (event.metaKey || event.ctrlKey || event.altKey || pending) return;
    const choice = choices[Number(event.key) - 1];
    if (choice) choose(choice);
    else if (event.key.toLowerCase() === "s" && canSkip) onSkip();
    else if (event.key === "Enter" && event.target === heading.current) submit();
  }

  const typeTile = canType && (
    <div className={`rounded-xl border p-4 sm:p-5 ${picked === TYPED ? "border-sign bg-ground outline-2 outline-sign" : "border-edge"}`}>
      <label className="flex cursor-pointer items-center gap-3 font-semibold">
        <input type="radio" name="answer" value={TYPED} checked={picked === TYPED} onChange={() => choose(TYPED)} className="size-5 shrink-0" />
        {choices.length > 0 ? `Type another ${name}` : `Type the ${name}`}
      </label>
      <input ref={input} type="text" inputMode="numeric" autoComplete="off" value={typed} aria-label={`${name}, typed by you`} aria-describedby="answer-warning"
        onFocus={() => setPicked(TYPED)} onChange={(event) => { setTyped(event.target.value); setMessage(""); }} className="field mt-3 text-lg sm:max-w-72" />
    </div>
  );

  return (
    <section aria-labelledby="house" onKeyDown={onKeyDown} className={`grid gap-x-12 gap-y-6 lg:grid-cols-[1fr_24rem] ${moved ? "slide-in" : ""}`}>
      <form className="flex min-w-0 flex-col gap-5" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <div>
          <h2 id="house" ref={heading} tabIndex={-1} className="text-4xl leading-[1.05] outline-none sm:text-5xl sm:leading-[1.05]">{house.address}</h2>
          <p className="mt-1.5 text-lg text-muted">{house.city}, {house.state} {house.values.zip}</p>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 font-sign text-2xl font-extrabold tracking-tight">{questionTitle(question)}</legend>
          <p className="mb-2 text-muted">
            {question.why}{question.reason === "above_arv" && " ARV is the estimated value after repairs."}
            {current && " The value in use now stays in your list until you decide."}
          </p>
          {doubtful && typeTile}
          {current && (
            <OptionTile field={field} value={current} label="In use now" checked={picked === current} onPick={() => choose(current)} />
          )}
          {options.map((option) => (
            <OptionTile key={option.value} field={field} value={option.value} label={current ? "New" : undefined} doubtful={doubtful}
              sources={option.sources} rows={option.rowIds.length} warnings={option.warnings}
              checked={picked === option.value} onPick={() => choose(option.value)} />
          ))}
          {!doubtful && typeTile}
        </fieldset>

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-3 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:px-0">
          <p id="answer-warning" role="status" className="flex gap-2 text-sm font-medium text-waiting-ink empty:hidden">
            {warning && <><Icon name="warning" /> {warning}</>}
          </p>
          <p role="alert" className="error">{message}</p>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <button disabled={pending} className={`${warning ? "button-plain" : "button"} col-span-2 sm:min-w-56`}>{pending ? "Saving" : save}</button>
            {canSkip && <button type="button" disabled={pending} className="button-plain" onClick={onSkip}>Skip for now</button>}
            <button type="button" disabled={pending} className="button-plain text-danger sm:ml-auto"
              onClick={() => send({ ...target, action: "reject" }, null, null)}>
              Reject house
            </button>
          </div>
          <p className="hidden text-sm text-muted lg:block">
            {choices.length > 0 && <><Key>1</Key>{choices.length > 1 && <> {choices.length === 2 ? "or" : "to"} <Key>{choices.length}</Key></>} to pick, </>}
            <Key>Enter</Key> to save{canSkip && <>, <Key>S</Key> to skip</>}
          </p>
        </div>
      </form>
      <HouseFacts house={house} />
    </section>
  );
}

const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="rounded border border-edge px-1.5 py-0.5 font-sans text-xs font-semibold text-ink">{children}</kbd>
);
