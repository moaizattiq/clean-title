import { count } from "@/lib/format";
import type { FileEffect } from "@/lib/rules/types";

export function Effect({ effect }: { effect: FileEffect }) {
  const lines = [
    effect.newHouses > 0 && `Adds ${count(effect.newHouses, "new house")} to your list.`,
    effect.updatedHouses > 0 && `Updates ${count(effect.updatedHouses, "house")} you already have.`,
    effect.answered > 0 && `Answers ${count(effect.answered, "house")} that ${effect.answered === 1 ? "was" : "were"} waiting for you.`,
    effect.nowWaiting > 0 && `${count(effect.nowWaiting, "house")} will wait for your answer.`,
    effect.newQuestions > 0 && `Asks ${count(effect.newQuestions, "new question")} about houses already in your list. Their old values stay in use until you decide.`,
  ].filter((line) => line !== false);

  return (
    <section aria-labelledby="effect-title" className="flex-1 rounded-2xl bg-ground p-6 sm:p-7">
      <h2 id="effect-title" className="mb-3 text-2xl sm:text-2xl">What accepting this file does</h2>
      {lines.length === 0 && <p>Nothing in your list changes.</p>}
      <ul className="flex list-disc flex-col gap-2 pl-5 lg:text-lg marker:text-sign">
        {[...lines, ...effect.notices].map((line) => <li key={line}>{line}</li>)}
      </ul>
    </section>
  );
}
