import { formatPercent, formatSource, toPercent } from "@/lib/format";
import type { SourceTrend } from "@/lib/rules/types";

const share = ({ problemRows, rows }: { problemRows: number; rows: number }) => toPercent(problemRows, rows);

export function SourceList({ trends }: { trends: SourceTrend[] }) {
  return (
    <ul className="border-t border-edge">
      {[...trends].sort((a, b) => share(b) - share(a)).map((trend) => (
        <li key={trend.source} className="border-b border-line py-3">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-semibold">{formatSource(trend.source)}</h3>
            <p><span className="font-semibold">{formatPercent(trend.problemRows, trend.rows)}</span> <span className="text-sm text-muted">{trend.problemRows} of {trend.rows} rows</span></p>
          </div>
          <div aria-hidden className="my-2.5 h-2.5 overflow-hidden rounded-full bg-lawn">
            <div className="h-full border-r-2 border-white bg-waiting" style={{ width: `${share(trend)}%` }} />
          </div>
          <Trend trend={trend} />
        </li>
      ))}
    </ul>
  );
}

function Trend({ trend }: { trend: SourceTrend }) {
  if (!trend.previous) return <p className="text-sm text-muted">First file from this source</p>;
  const before = share(trend.previous);
  const change = share(trend) - before;
  if (change === 0) return <p className="text-sm text-muted">Same as last time</p>;
  return (
    <p className={`text-sm font-medium ${change < 0 ? "text-ready" : "text-waiting-ink"}`}>
      {change < 0 ? "Better" : "Worse"} than last time, {change < 0 ? "down" : "up"} from {before}%
    </p>
  );
}
