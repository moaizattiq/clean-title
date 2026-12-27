"use client";

import { useLayoutEffect, useRef } from "react";
import { useArrived } from "@/components/use-arrived";

const DURATION = 1100;

/** Counts up to a percentage once. Screen readers get the final number only. */
export function CountUp({ value }: { value: number }) {
  const arrived = useArrived();
  const number = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = number.current;
    if (!element || !arrived || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const digits = Number.isInteger(value) ? 0 : 1;
    const start = performance.now();
    let frame = 0;
    const show = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - start) / DURATION);
      element.textContent = `${(value * (1 - (1 - progress) ** 4)).toFixed(digits)}%`;
      if (progress < 1) frame = requestAnimationFrame(show);
    };
    show(start);
    return () => {
      cancelAnimationFrame(frame);
      element.textContent = `${value}%`;
    };
  }, [arrived, value]);

  return (
    <>
      <span className="sr-only">{value}%</span>
      <span ref={number} aria-hidden>{value}%</span>
    </>
  );
}
