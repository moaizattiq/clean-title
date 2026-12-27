"use client";

import { useActionState } from "react";
import { importSampleAction } from "@/lib/server/actions";

type Props = { which: "sample" | "week-2"; children: string; plain?: boolean };

export function SampleButton({ which, children, plain = false }: Props) {
  const [state, action, pending] = useActionState(importSampleAction, null);
  return (
    <form action={action}>
      <input type="hidden" name="which" value={which} />
      <button disabled={pending} className={`${plain ? "button-plain" : "button"} w-full sm:w-auto`}>{pending ? "Checking every row" : children}</button>
      <p role="alert" className="error mt-2">{state?.message}</p>
    </form>
  );
}
