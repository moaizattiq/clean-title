import type { FileEffect, House, SourceTrend, Stats } from "./types";

/** What changes in the saved list when one more file joins it. */
export function describeEffect(before: House[], after: House[]): FileEffect {
  const old = new Map(before.map((house) => [house.key, house]));
  const known = after.filter((house) => old.has(house.key));
  return {
    newHouses: after.length - known.length,
    updatedHouses: known.filter((house) => house.rowIds.length > old.get(house.key)!.rowIds.length).length,
    newQuestions: known.flatMap((house) =>
      house.questions.filter((question) => !old.get(house.key)!.questions.some((earlier) => earlier.field === question.field)),
    ).length,
    notices: known.flatMap((house) => house.notices.filter((notice) => !old.get(house.key)!.notices.includes(notice))),
  };
}

/** Each source next to the last earlier file that had it. `earlier` starts with the oldest file. */
export function sourceTrends(current: Stats, earlier: Stats[]): SourceTrend[] {
  return current.sources.map((now) => {
    const last = earlier.flatMap((stats) => stats.sources).findLast((past) => past.source === now.source);
    return { ...now, previous: last ? { rows: last.rows, problemRows: last.problemRows } : null };
  });
}
