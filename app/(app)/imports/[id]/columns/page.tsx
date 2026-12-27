import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ColumnForm } from "@/components/columns/column-form";
import { getDb } from "@/db";
import { requireUser } from "@/lib/server/session";
import { loadColumnCheck } from "@/lib/server/workspace";

export const metadata: Metadata = { title: "Check the columns" };

export default async function ColumnsPage({ params }: PageProps<"/imports/[id]/columns">) {
  const user = await requireUser();
  const id = z.uuid().safeParse((await params).id);
  const check = id.success ? await loadColumnCheck(getDb(), user.id, id.data) : null;
  if (!check) notFound();
  return (
    <>
      <div className="max-w-2xl">
        <h1>What do these columns mean?</h1>
        <p className="mt-3 text-lg text-muted">
          <span className="font-semibold break-words text-ink">{check.record.fileName}</span> has headings we do not know. Tell us what each one holds.
        </p>
      </div>
      <ColumnForm id={check.record.id} columns={check.columns} />
    </>
  );
}
