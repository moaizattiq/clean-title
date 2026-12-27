"use client";

import { useEffect, useRef } from "react";
import { useArrived } from "@/components/use-arrived";

/** After the last answer the page changes in place, so this moves the person to the good news. */
export function DoneHeading() {
  const arrived = useArrived();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!arrived) return;
    scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [arrived]);
  return <h1 ref={heading} tabIndex={-1} className="outline-none">Every house is decided</h1>;
}
