"use client";

import { useSyncExternalStore } from "react";

const OPTIONS = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" } as const;
const subscribe = () => () => {};

/** Shows a time in the visitor's own time zone. The server does not know it, so it sends UTC first. */
export function LocalTime({ at }: { at: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () => new Date(at).toLocaleString("en-US", OPTIONS),
    () => `${new Date(at).toLocaleString("en-US", { ...OPTIONS, timeZone: "UTC" })} UTC`,
  );
  return <time dateTime={at}>{text}</time>;
}
