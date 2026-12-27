import type { FileEffect, House, SourceTrend, Stats } from "./types";

/** What accepting a file would do: compares the saved list without the file and with it. */
export function describeEffect(before: House[], after: House[]): FileEffect {
  const old = new Map(before.map((house) => [house.key, house]));
  const effect: FileEffect = { newHouses: 0, updatedHouses: 0, nowWaiting: 0, answered: 0, newQuestions: 0, notices: [] };
  for (const house of after) {
    const saved = old.get(house.key);
    if (house.status === "waiting" && saved?.status !== "waiting") effect.nowWaiting++;
    if (house.status === "ready" && saved?.status === "waiting") effect.answered++;
    if (!saved) {
      effect.newHouses++;
      continue;
    }
    if (JSON.stringify(saved.values) !== JSON.stringify(house.values)) effect.updatedHouses++;
    const alreadyAsked = saved.questions.map((question) => question.field);
    effect.newQuestions += house.questions.filter((question) => !alreadyAsked.includes(question.field)).length;
    for (const notice of house.notices) {
      if (!saved.notices.includes(notice)) effect.notices.push(`${house.address}, ${house.city}: ${notice}`);
    }
  }
  return effect;
}

/** Puts each source next to the last earlier file that had it. `earlier` starts with the oldest file. */
export function sourceTrends(current: Stats, earlier: Stats[]): SourceTrend[] {
  return current.sources.map((now) => {
    const last = earlier.flatMap((stats) => stats.sources).findLast((source) => source.source === now.source);
    return { ...now, previous: last ? { rows: last.rows, problemRows: last.problemRows } : null };
  });
}
