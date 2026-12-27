import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** True when a person just came here inside the app, and false on a page reload, so arrival motion plays once. */
export function useArrived(): boolean {
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  return useState(inBrowser)[0];
}
