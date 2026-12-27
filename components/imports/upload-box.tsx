"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type DragEvent } from "react";
import { Icon } from "@/components/icons";
import { formatNumber } from "@/lib/format";
import { uploadAction } from "@/lib/server/actions";

type Props = { maxBytes: number; maxRows: number };

export function UploadBox({ maxBytes, maxRows }: Props) {
  const [state, action, pending] = useActionState(uploadAction, null);
  const [problem, setProblem] = useState("");
  const [fileName, setFileName] = useState("");
  const [over, setOver] = useState(false);

  function send(files: FileList | null) {
    const file = files?.[0];
    if (!file || pending) return;
    const found = findProblem(files, file, maxBytes);
    setProblem(found);
    if (found) return;
    setFileName(file.name);
    const form = new FormData();
    form.set("file", file);
    startTransition(() => action(form));
  }

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    send(event.dataTransfer.files);
  };

  return (
    <div className="flex h-full flex-col">
      <label onDrop={drop} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        className={`relative flex min-h-56 h-full cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-6 text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${over ? "border-sign bg-sign-soft" : "border-edge bg-ground/60 hover:border-sign hover:bg-ground"}`}>
        <Icon name="upload" className="mb-2 size-9 text-sign" />
        <span className="text-lg font-semibold">
          {pending ? `Checking ${fileName}` : over ? "Let go to upload" : <><span className="underline underline-offset-4">Choose a CSV file</span><span className="hidden sm:inline"> or drop it here</span></>}
        </span>
        <span id="upload-limits" className="text-sm text-muted">Up to {formatNumber(maxBytes / 1_000_000)} MB and {formatNumber(maxRows)} rows</span>
        <input type="file" accept=".csv,text/csv" disabled={pending} aria-describedby="upload-limits upload-problem" className="sr-only"
          onChange={(event) => { send(event.target.files); event.target.value = ""; }} />
      </label>
      <p id="upload-problem" role="alert" className="error mt-2">
        {problem || (!pending && state?.message)}
        {!problem && !pending && state?.importId && <> <Link href={`/imports/${state.importId}`} className="link">Open the first import</Link></>}
      </p>
    </div>
  );
}

function findProblem(files: FileList, file: File, maxBytes: number): string {
  if (files.length > 1) return "Upload one file at a time.";
  if (!file.name.toLowerCase().endsWith(".csv")) return `"${file.name}" is not a CSV file. In your spreadsheet, save it as CSV first.`;
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > maxBytes) return `"${file.name}" is ${(file.size / 1_000_000).toFixed(1)} MB. The limit is ${maxBytes / 1_000_000} MB, so split it into smaller files.`;
  return "";
}
