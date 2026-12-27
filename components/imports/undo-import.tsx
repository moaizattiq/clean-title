"use client";

import { Confirm } from "@/components/confirm";
import { undoImportAction } from "@/lib/server/actions";

export function UndoImport({ id, fileName }: { id: string; fileName: string }) {
  return (
    <Confirm open="Undo this import" title="Take this file back out?" confirm="Undo this import" danger action={() => undoImportAction(id)}>
      <p>Everything <span className="font-semibold break-words text-ink">{fileName}</span> added leaves your clean list, and answers that were based on its rows stop counting. You can import the file again later.</p>
    </Confirm>
  );
}
