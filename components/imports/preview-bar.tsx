"use client";

import { useTransition } from "react";
import { acceptImportAction, cancelImportAction } from "@/lib/server/actions";

export function PreviewBar({ id, fileName }: { id: string; fileName: string }) {
  const [accepting, startAccept] = useTransition();
  const [cancelling, startCancel] = useTransition();
  const busy = accepting || cancelling;
  return (
    <section aria-label="Decide on this file" className="sticky bottom-0 z-10 -mx-4 -mb-16 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
      <div className="flex items-center gap-3">
        <p className="mr-auto hidden min-w-0 sm:block"><span className="font-semibold break-words">{fileName}</span> <span className="text-muted">is not in your list yet.</span></p>
        <button disabled={busy} className="button-plain" onClick={() => startCancel(() => cancelImportAction(id))}>{cancelling ? "Removing" : "Cancel"}</button>
        <button disabled={busy} className="button flex-1 sm:flex-none" onClick={() => startAccept(() => acceptImportAction(id))}>{accepting ? "Adding to your list" : "Accept this file"}</button>
      </div>
    </section>
  );
}
