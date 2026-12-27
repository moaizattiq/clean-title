import { BeforeAfter } from "@/components/before-after";
import { formatNumber } from "@/lib/format";
import { CrossOut } from "./cross-out";
import type { Fix, FixGroup } from "./fix-groups";

const SHOWN = 3;

export function FixList({ groups }: { groups: FixGroup[] }) {
  return (
    <ul className="border-t border-line">
      {groups.map(({ title, why, count, examples }) => (
        <li key={title} className="grid gap-x-10 gap-y-3 border-b border-line py-7 lg:grid-cols-[26rem_1fr]">
          <div className="grid grid-cols-[5rem_1fr] content-start items-baseline">
            <p className="font-sign text-4xl leading-none font-black tracking-tight text-sign">{formatNumber(count)}</p>
            <h3 className="text-lg leading-snug font-semibold">{title}</h3>
            <p className="col-start-2 mt-1 text-sm text-muted">{why}</p>
          </div>
          <div className="min-w-0">
            <CrossOut><Examples fixes={examples.slice(0, SHOWN)} /></CrossOut>
            {examples.length > SHOWN && (
              <details className="group">
                <summary className="link flex min-h-11 w-fit items-center text-sm">
                  <span className="group-open:hidden">Show more examples</span><span className="hidden group-open:inline">Show fewer</span>
                </summary>
                <Examples fixes={examples.slice(SHOWN)} />
                {count > examples.length && <p className="pt-2 text-sm text-muted">The change log has all {formatNumber(count)}.</p>}
              </details>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Examples({ fixes }: { fixes: Fix[] }) {
  return (
    <ul>
      {fixes.map((fix, i) => (
        <li key={i} className="grid gap-x-4 py-1 sm:grid-cols-[minmax(0,1fr)_14rem] lg:grid-cols-[minmax(0,24rem)_1fr]">
          <BeforeAfter from={fix.from} to={fix.to} />
          <span className="text-sm text-muted">{fix.field}, {fix.address}</span>
        </li>
      ))}
    </ul>
  );
}
