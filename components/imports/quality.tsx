import { formatPercent, toPercent } from "@/lib/format";
import type { Stats } from "@/lib/rules/types";
import { CountUp } from "./count-up";

/** The score of the file, on a road sign. `fill` makes it as tall as the map beside it. */
export function Quality({ stats, fill }: { stats: Stats; fill: boolean }) {
  return (
    <dl className={`sign flex flex-col justify-between gap-x-10 gap-y-7 ${fill ? "flex-1" : ""} px-7 pt-10 pb-8 sm:flex-row sm:items-end sm:px-9 lg:flex-col lg:items-stretch`}>
      <div className="flex flex-col-reverse justify-end">
        <dd className="mt-1 text-sign-soft">{stats.ready} of {stats.houses} houses needed no one</dd>
        <dt className="mt-3 font-sign text-2xl leading-tight font-extrabold">Ready on arrival</dt>
        <dd className="font-sign text-7xl leading-[0.85] font-black tracking-[-0.04em] sm:text-8xl"><CountUp value={toPercent(stats.ready, stats.houses)} /></dd>
      </div>
      <div className="flex max-w-72 flex-col-reverse justify-end lg:max-w-none lg:border-t-2 lg:border-white/30 lg:pt-6">
        <dd className="mt-1 text-sm text-sign-soft">{stats.complete} of {stats.houses} are ready and have a price, size, ZIP, beds and baths</dd>
        <dt className="mt-1.5 font-semibold">Fully complete</dt>
        <dd className="font-sign text-4xl leading-none font-extrabold tracking-tight">{formatPercent(stats.complete, stats.houses)}</dd>
      </div>
    </dl>
  );
}
