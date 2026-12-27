"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Crosses out the old values inside it, then shows the new ones, when it scrolls into view. */
export function CrossOut({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = box.current;
    if (!element || element.getBoundingClientRect().top < innerHeight) return;
    element.dataset.cross = "wait";
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.cross = "go";
      observer.disconnect();
    }, { rootMargin: "0px 0px -20% 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={box}>{children}</div>;
}
