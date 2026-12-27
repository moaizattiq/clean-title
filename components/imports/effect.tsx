import { count } from "@/lib/format";
import type { FileEffect, Stats } from "@/lib/rules/types";

export function Effect({ effect, stats }: { effect: FileEffect; stats: Stats }) {
  const lines = [
    effect.newHouses > 0 && `Adds ${count(effect.newHouses, "new house")} to your list.`,
    effect.updatedHouses > 0 && `Updates ${count(effect.updatedHouses, "house")} you already have.`,
    stats.waiting > 0 && `${count(stats.waiting, "house")} from this file will wait for your answer.`,
    effect.newQuestions > 0 && `Asks ${count(effect.newQuestions, "new question")} about houses already in your list. Their old values stay in use until you decide.`,
  ].filter((line) => line !== false);

  return (
    <section aria-labelledby="effect-title" className="max-w-3xl">
      <h2 id="effect-title" className="mb-3">What accepting this file does</h2>
      {lines.length === 0 && <p>Nothing in your list changes.</p>}
      <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-edge">
        {[...lines, ...effect.notices].map((line) => <li key={line}>{line}</li>)}
      </ul>
    </section>
  );
}
