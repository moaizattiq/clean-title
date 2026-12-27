import Link from "next/link";
import { LocalTime } from "@/components/local-time";
import { count, formatPercent } from "@/lib/format";
import type { listImports } from "@/lib/server/workspace";

type Item = Awaited<ReturnType<typeof listImports>>[number];

const STATUS: Record<Item["status"], string> = {
  matching: "Columns need checking", preview: "Not accepted yet", accepted: "Accepted", undone: "Undone",
};

export function ImportList({ imports }: { imports: Item[] }) {
  return (
    <ul className="border-t border-line">
      {imports.map((item) => (
        <li key={item.id} className="relative grid grid-cols-[1fr_auto] items-center gap-x-4 border-b border-line py-5 hover:bg-ground sm:grid-cols-[1fr_12rem_11rem] sm:px-3">
          <div className="min-w-0">
            <Link href={item.status === "matching" ? `/imports/${item.id}/columns` : `/imports/${item.id}`}
              className="font-semibold break-words underline decoration-edge underline-offset-4 after:absolute after:inset-0">
              {item.fileName}
            </Link>
            <p className="text-sm text-muted">
              {item.stats && `${count(item.stats.rows, "row")}, ${count(item.stats.houses, "house")}`}
              {item.status === "matching" && "Tell us what the new columns mean"}
            </p>
          </div>
          <p className="order-last col-span-2 mt-1 text-sm sm:order-none sm:col-span-1 sm:mt-0">
            <span className={item.status === "matching" || item.status === "preview" ? "font-semibold text-waiting-ink" : "font-medium"}>{STATUS[item.status]}</span>
            <span className="text-muted sm:block"><span className="sm:hidden">, </span><LocalTime at={(item.acceptedAt ?? item.createdAt).toISOString()} /></span>
          </p>
          {item.stats && (
            <p className={`text-right ${item.status === "undone" ? "text-muted" : ""}`}>
              <span className="font-sign text-2xl leading-tight font-extrabold">{formatPercent(item.stats.ready, item.stats.houses)}</span>
              <span className="block text-sm text-muted">ready on arrival</span>
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
