import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { acceptImportAction, cancelImportAction } from "@/lib/server/actions";
import { getDb } from "@/db";
import { formatPercent } from "@/lib/format";
import { FIELD_NAMES } from "@/lib/rules/build-houses";
import type { CoreField } from "@/lib/rules/types";
import { requireUser } from "@/lib/server/session";
import { loadImport } from "@/lib/server/workspace";

export default async function ImportPage({ params }: PageProps<"/imports/[id]">) {
  const user = await requireUser();
  const id = z.uuid().safeParse((await params).id);
  const result = id.success ? await loadImport(getDb(), user.id, id.data) : null;
  if (!result) notFound();
  const { record, stats, houses, rejectedRows } = result;

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold break-words">{record.fileName}</h1>
        <p className="text-muted">{stats.rows} rows became {stats.houses} houses.</p>
      </div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Total label="Ready on arrival" value={formatPercent(stats.ready, stats.houses)} />
        <Total label="Fully complete" value={formatPercent(stats.complete, stats.houses)} />
        <Total label="Ready houses" value={stats.ready} />
        <Total label="Waiting for you" value={stats.waiting} />
      </dl>

      <section aria-labelledby="map-title">
        <h2 id="map-title" className="mb-3 text-xl font-semibold">Every house in this file</h2>
        <ul className="flex flex-wrap gap-1">
          {houses.map((house) => (
            <li key={house.key} title={`${house.address}: ${house.status}`}
              className={`flex size-6 items-center justify-center rounded-sm ${house.status === "ready" ? "bg-ready" : "bg-waiting"}`}>
              {house.status === "waiting" && <span className="size-2 rounded-full bg-white" />}
              <span className="sr-only">{house.address}: {house.status}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="fields-title">
        <h2 id="fields-title" className="mb-3 text-xl font-semibold">What was wrong, and what we fixed</h2>
        <table className="w-full text-left tabular-nums">
          <thead><tr className="border-b border-line"><th>Field</th><th>Bad or missing rows</th><th>Filled</th><th>Houses still without</th></tr></thead>
          <tbody>
            {Object.entries(stats.fields).map(([field, count]) => (
              <tr key={field} className="border-b border-line">
                <th className="py-2 font-medium">{FIELD_NAMES[field as CoreField]}</th>
                <td>{count.badRows}</td><td>{count.filledRows}</td><td>{count.housesLeft}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {rejectedRows.length > 0 && (
        <section aria-labelledby="rejected-title">
          <h2 id="rejected-title" className="mb-3 text-xl font-semibold">Rows we could not use</h2>
          <ul>{rejectedRows.map((row) => <li key={row.rowId}>Row {row.rowNumber}: {row.reason}</li>)}</ul>
        </section>
      )}

      {record.status === "preview" ? (
        <div className="flex flex-wrap gap-3">
          <form action={acceptImportAction.bind(null, record.id)}><button className="button">Accept this file</button></form>
          <form action={cancelImportAction.bind(null, record.id)}><button className="button-plain">Cancel</button></form>
        </div>
      ) : (
        <Link href="/review" className="button self-start">Review houses</Link>
      )}
    </>
  );
}

function Total({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card flex flex-col-reverse">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-3xl font-bold tabular-nums">{value}</dd>
    </div>
  );
}
