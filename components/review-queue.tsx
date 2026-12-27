"use client";

import { useState } from "react";
import type { House } from "@/lib/rules/types";
import { ReviewCard } from "./review-card";

/** One house at a time. Skipped houses go to the back of the line. */
export function ReviewQueue({ houses }: { houses: House[] }) {
  const [skipped, setSkipped] = useState<string[]>([]);
  const order = [...houses.filter((h) => !skipped.includes(h.key)), ...skipped.flatMap((key) => houses.find((h) => h.key === key) ?? [])];
  const [house] = order;
  return (
    <ReviewCard key={`${house.key}:${house.questions[0].field}`} house={house}
      onSkip={() => setSkipped((keys) => [...keys.filter((key) => key !== house.key), house.key])} />
  );
}
