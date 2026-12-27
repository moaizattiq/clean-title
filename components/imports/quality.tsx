import { formatPercent, toPercent } from "@/lib/format";
import type { Stats } from "@/lib/rules/types";
import { CountUp } from "./count-up";

export function Quality({ stats }: { stats: Stats }) {
  return (
    <dl className="flex flex-col gap-6 sm:flex-row sm:gap-12 lg:flex-col lg:gap-8">
      <div className="flex flex-col-reverse justify-end">
        <dd className="mt-1 max-w-72 text-muted">{stats.ready} of {stats.houses} houses needed no one</dd>
        <dt className="text-lg font-semibold">Ready on arrival</dt>
        <dd className="text-7xl leading-none font-extrabold tracking-[-0.04em] text-ready sm:text-8xl"><CountUp value={toPercent(stats.ready, stats.houses)} /></dd>
      </div>
      <div className="flex flex-col-reverse justify-end">
        <dd className="mt-1 max-w-72 text-muted">{stats.complete} of {stats.houses} are ready and have a price, size, ZIP, beds and baths</dd>
        <dt className="font-semibold">Fully complete</dt>
        <dd className="text-4xl leading-tight font-bold tracking-tight">{formatPercent(stats.complete, stats.houses)}</dd>
      </div>
    </dl>
  );
}
