import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { toMapHouse } from "@/components/describe";
import { Effect } from "@/components/imports/effect";
import { FieldTable } from "@/components/imports/field-table";
import { fixCount, groupFixes } from "@/components/imports/fix-groups";
import { FixList } from "@/components/imports/fix-list";
import { PreviewBar } from "@/components/imports/preview-bar";
import { Quality } from "@/components/imports/quality";
import { SourceList } from "@/components/imports/source-list";
import { UndoImport } from "@/components/imports/undo-import";
import { LocalTime } from "@/components/local-time";
import { LotMap } from "@/components/lot-map";
import { getDb } from "@/db";
import { count } from "@/lib/format";
import { requireUser } from "@/lib/server/session";
import { loadImport } from "@/lib/server/workspace";

export const metadata: Metadata = { title: "Import result" };

export default async function ImportPage({ params }: PageProps<"/imports/[id]">) {
  const user = await requireUser();
  const id = z.uuid().safeParse((await params).id);
  const result = id.success ? await loadImport(getDb(), user.id, id.data) : null;
  if (!result) notFound();
  const { record, stats, houses, rejectedRows, trends, effect } = result;
  if (record.status === "matching") redirect(`/imports/${record.id}/columns`);
  const groups = groupFixes(houses);

  return (
    <>
      <div className="-mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="break-words">{record.fileName}</h1>
          <p className="mt-2 text-lg text-muted">
            {count(stats.rows, "row")} became {count(stats.houses, "house")}.{" "}
            {record.status === "accepted" && record.acceptedAt && <>Accepted <LocalTime at={record.acceptedAt.toISOString()} />.</>}
            {record.status === "undone" && "This import was undone, so nothing here is in your list."}
          </p>
        </div>
        {record.status === "accepted" && <Link href="/review" className="button">Go to review</Link>}
      </div>

      <section aria-labelledby="map-title" className="grid gap-4 lg:grid-cols-[23rem_minmax(0,1fr)]">
        <h2 id="map-title" className="sr-only">How good this file was</h2>
        <div className="flex flex-col gap-4">
          <Quality stats={stats} fill={record.status !== "preview"} />
          {record.status === "preview" && <Effect effect={effect} />}
        </div>
        <LotMap title="Every house in this file, as it arrived" houses={houses.map(toMapHouse)} canOpen={record.status === "accepted"} motion={record.status === "preview" ? "gather" : undefined} />
      </section>

      <section aria-labelledby="fixes-title">
        <h2 id="fixes-title">What we fixed</h2>
        <p className="mt-1 mb-4 text-muted">{fixCount(groups)}, all made by written rules. The change log lists every one.</p>
        <FixList groups={groups} />
      </section>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <section aria-labelledby="fields-title">
          <h2 id="fields-title" className="mb-4">What was missing</h2>
          <FieldTable fields={stats.fields} />
        </section>
        <section aria-labelledby="sources-title">
          <h2 id="sources-title" className="mb-1">Problems by source</h2>
          <p className="mb-4 text-sm text-muted">Rows with a bad or missing price, size, ZIP, beds or baths.</p>
          <SourceList trends={trends} />
        </section>
      </div>

      {rejectedRows.length > 0 && (
        <section aria-labelledby="rejected-title">
          <h2 id="rejected-title">{count(rejectedRows.length, "row")} we could not use</h2>
          <p className="mt-1 mb-3 text-muted">We cannot tell which house these rows are about.</p>
          <ul className="max-h-80 overflow-y-auto border-t border-line">
            {rejectedRows.map((row) => (
              <li key={row.rowId} className="flex gap-6 border-b border-line py-2"><span className="w-20 font-medium">Row {row.rowNumber}</span>{row.reason}</li>
            ))}
          </ul>
        </section>
      )}

      {record.status === "preview" && <PreviewBar id={record.id} fileName={record.fileName} />}
      {record.status === "accepted" && (
        <section aria-labelledby="undo-title" className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <div>
            <h2 id="undo-title" className="text-xl sm:text-xl">Wrong file?</h2>
            <p className="text-muted">You can take it back out of your list.</p>
          </div>
          <UndoImport id={record.id} fileName={record.fileName} />
        </section>
      )}
    </>
  );
}
