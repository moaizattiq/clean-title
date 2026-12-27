"use client";

import { useActionState } from "react";
import { importSampleAction } from "@/lib/server/actions";

export function SampleButton() {
  const [state, action, pending] = useActionState(importSampleAction, null);
  return (
    <form action={action}>
      <button disabled={pending} className="button">{pending ? "Checking 187 rows…" : "Use the sample file"}</button>
      {state && <p role="alert" className="mt-2 text-sm text-danger">{state.message}</p>}
    </form>
  );
}
