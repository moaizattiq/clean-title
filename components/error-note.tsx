"use client";

import { useEffect } from "react";

export function ErrorNote({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="flex max-w-prose flex-col items-start gap-4">
      <h1>This page did not load</h1>
      <p className="text-lg text-muted">Everything you saved before this is safe. Try again, and if it still fails, wait a minute first.</p>
      <button onClick={retry} className="button">Try again</button>
    </div>
  );
}
