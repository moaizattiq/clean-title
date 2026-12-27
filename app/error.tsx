"use client";

import { ErrorNote } from "@/components/error-note";

export default function StartError(props: { error: unknown; retry: () => void }) {
  return <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6"><ErrorNote {...props} /></main>;
}
