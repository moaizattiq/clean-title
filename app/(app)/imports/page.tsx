import Link from "next/link";
import { SampleButton } from "@/components/sample-button";
import { getDb } from "@/db";
import { formatPercent } from "@/lib/format";
import { requireUser } from "@/lib/server/session";
import { listImports } from "@/lib/server/workspace";

const STATUS = { matching: "Columns need checking", preview: "Not accepted yet", accepted: "Accepted", undone: "Undone" };

export default async function ImportsPage() {
  const user = await requireUser();
  const imports = await listImports(getDb(), user.id);
  const hasAccepted = imports.some((item) => item.status === "accepted");
  return (
    <>
      <h1 className="text-3xl font-bold">Imports</h1>
      {!hasAccepted && <SampleButton />}
      {imports.length === 0 && <p className="text-muted">No files yet. The sample has 187 messy rows from five sources.</p>}
      <ul className="flex flex-col gap-3">
        {imports.map((item) => (
          <li key={item.id} className="card flex flex-wrap items-center justify-between gap-2">
            <Link href={`/imports/${item.id}`} className="font-semibold underline">{item.fileName}</Link>
            <span className="text-sm text-muted">
              {STATUS[item.status]}
              {item.stats && ` · ${formatPercent(item.stats.ready, item.stats.houses)} ready on arrival`}
            </span>
          </li>
        ))}
      </ul>
      {hasAccepted && (
        <div className="flex flex-wrap gap-3">
          <Link href="/review" className="button">Review houses</Link>
          <a href="/export/houses" download className="button-plain">Download clean list</a>
          <a href="/export/changes" download className="button-plain">Download change log</a>
        </div>
      )}
    </>
  );
}
