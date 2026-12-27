import type { Metadata } from "next";
import Link from "next/link";
import { Downloads } from "@/components/downloads";
import { ImportList } from "@/components/imports/import-list";
import { SampleButton } from "@/components/imports/sample-button";
import { SamplePeek } from "@/components/imports/sample-peek";
import { UploadBox } from "@/components/imports/upload-box";
import { getDb } from "@/db";
import { count } from "@/lib/format";
import { MAX_BYTES, MAX_ROWS } from "@/lib/rules/read-csv";
import { requireUser } from "@/lib/server/session";
import { listImports, loadWorkspace } from "@/lib/server/workspace";

export const metadata: Metadata = { title: "Imports" };

export default async function ImportsPage() {
  const user = await requireUser();
  const db = getDb();
  const imports = await listImports(db, user.id);
  const accepted = imports.filter((item) => item.status === "accepted").map((item) => item.fileName);
  const hasSample = accepted.includes("messy-properties.csv");
  const upload = <UploadBox maxBytes={MAX_BYTES} maxRows={MAX_ROWS} />;

  if (imports.length === 0) {
    return (
      <>
        <div className="max-w-2xl">
          <h1>Start with a file</h1>
          <p className="mt-3 text-lg text-muted">You will see what arrived, what we fixed and what needs you. Nothing joins your clean list until you accept it.</p>
        </div>
        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
          <section aria-labelledby="sample-title" className="flex flex-col gap-4 rounded-lg bg-ground p-4 sm:p-8">
            <h2 id="sample-title">Try it with 187 messy rows</h2>
            <p className="text-muted">The sample comes from five sources, with repeated houses, missing values and dates in four styles.</p>
            <SamplePeek />
            <SampleButton which="sample">Use the sample file</SampleButton>
          </section>
          <section aria-labelledby="upload-title" className="flex flex-col gap-4">
            <h2 id="upload-title">Or upload your own</h2>
            {upload}
          </section>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>Imports</h1>
      {accepted.length > 0 && <CleanList db={db} userId={user.id} />}
      <section aria-labelledby="add-title" className="grid gap-6 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div className="flex flex-col items-start gap-4">
          <h2 id="add-title">Add a file</h2>
          <p className="text-muted">You see the result first. Nothing joins your clean list until you accept it.</p>
          {!hasSample && <SampleButton which="sample">Use the sample file</SampleButton>}
          {hasSample && !accepted.includes("week-2.csv") && (
            <>
              <p className="text-muted">The week 2 file has new prices for houses you already have, so you can see what a later file does.</p>
              <SampleButton which="week-2" plain>Try the week 2 file</SampleButton>
            </>
          )}
        </div>
        {upload}
      </section>
      <section aria-labelledby="past-title">
        <h2 id="past-title" className="mb-4">Past imports</h2>
        <ImportList imports={imports} />
      </section>
    </>
  );
}

async function CleanList({ db, userId }: { db: ReturnType<typeof getDb>; userId: string }) {
  const { houses } = await loadWorkspace(db, userId);
  const ready = houses.filter((house) => house.status === "ready").length;
  const open = houses.filter((house) => house.status !== "rejected" && house.questions.length > 0).length;
  return (
    <section aria-labelledby="list-title" className="flex flex-col gap-5 rounded-lg bg-ground p-5 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h2 id="list-title">Your clean list has {count(ready, "house")}</h2>
        <p className="mt-1 text-muted">
          {open > 0 ? `${count(open, "house needs", "houses need")} an answer from you.` : "Every question is answered."}
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        {open > 0 && <Link href="/review" className="button">Review {count(open, "house")}</Link>}
        <Downloads main={open === 0} />
      </div>
    </section>
  );
}
