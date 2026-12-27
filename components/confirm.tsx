"use client";

import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import type { FormState } from "@/lib/server/actions";

type Props = {
  open: ReactNode;
  openClass?: string;
  title: string;
  children: ReactNode;
  confirm: string;
  danger?: boolean;
  action: () => Promise<FormState>;
};

/** A button that asks once more before it does something big. */
export function Confirm({ open, openClass = "button-plain", title, children, confirm, danger = false, action }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const run = () => startTransition(async () => {
    const problem = await action();
    if (problem) return setMessage(problem.message);
    dialog.current?.close();
  });

  return (
    <>
      <button type="button" className={openClass} onClick={() => { setMessage(""); dialog.current?.showModal(); }}>{open}</button>
      <dialog ref={dialog} aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-7 text-ink backdrop:bg-sign-deep/60">
        <h2 id={titleId}>{title}</h2>
        <div className="mt-3 text-muted">{children}</div>
        <p role="alert" className="error mt-3">{message}</p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="button-plain" onClick={() => dialog.current?.close()}>Go back</button>
          <button type="button" disabled={pending} className={danger ? "button-danger" : "button"} onClick={run}>{confirm}</button>
        </div>
      </dialog>
    </>
  );
}
