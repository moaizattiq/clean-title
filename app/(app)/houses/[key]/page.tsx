import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { questionNote } from "@/components/describe";
import { ChangeValue } from "@/components/houses/change-value";
import { CompareTable, type OriginalRow } from "@/components/houses/compare-table";
import { HouseVerdict } from "@/components/houses/house-verdict";
import { Timeline, type TimelineFile } from "@/components/houses/timeline";
import { Icon } from "@/components/icons";
import { LotLabel, lotStatus } from "@/components/lot";
import { houseType, seedOf } from "@/components/roof";
import { Scene } from "@/components/scene";
import { isOpen, type Ranges } from "@/components/review/types";
import { getDb } from "@/db";
import { PRICE_RANGE, SIZE_RANGE } from "@/lib/rules/clean";
import type { House, HouseField } from "@/lib/rules/types";
import { requireUser } from "@/lib/server/session";
import { listImports, loadHouse, type HouseRow } from "@/lib/server/workspace";

export const metadata: Metadata = { title: "House" };

const RANGES: Ranges = { list_price: PRICE_RANGE, sqft: SIZE_RANGE };
const EDITABLE = ["list_price", "sqft", "zip"] as const;
const isEditable = (field: HouseField): field is (typeof EDITABLE)[number] => EDITABLE.some((name) => name === field);

export default async function HousePage({ params }: PageProps<"/houses/[key]">) {
  const user = await requireUser();
  const db = getDb();
  const key = decodeURIComponent((await params).key);
  const [found, imports] = await Promise.all([loadHouse(db, user.id, key), listImports(db, user.id)]);
  if (!found) notFound();
  const { house } = found;
  const files = groupByFile(found.rows, imports);

  return (
    <>
      <div className="flex flex-col gap-5">
        <Link href="/houses" className="link flex min-h-11 w-fit items-center gap-2"><Icon name="back" /> All houses</Link>
        <div className="grid items-center gap-x-10 gap-y-7 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <h1 className="sm:text-6xl">{house.address}</h1>
            <p className="mt-2 mb-4 text-lg text-muted">{house.city}, {house.state} {house.values.zip}</p>
            <LotLabel status={lotStatus(house)} />
            <div className="mt-7 flex flex-wrap gap-3">
              {isOpen(house) && <Link href={`/review?house=${encodeURIComponent(house.key)}`} className="button">Answer the question</Link>}
              <HouseVerdict houseKey={house.key} rowIds={house.rowIds} address={house.address} rejected={house.status === "rejected"} />
            </div>
          </div>
          <Scene status={lotStatus(house)} type={houseType(house.values.property_type)} seed={seedOf(house.key)} className="h-44 w-full rounded-2xl sm:h-60" />
        </div>
        <Notes house={house} />
      </div>

      <section aria-labelledby="values-title">
        <h2 id="values-title">Values and where they came from</h2>
        <p className="mt-1 mb-4 text-muted">The original rows are never changed.</p>
        <CompareTable house={house} rows={files.flatMap((file) => file.rows)}
          edit={(field) => isEditable(field) && house.status !== "rejected" && (
            <ChangeValue houseKey={house.key} rowIds={house.rowIds} field={field} value={String(house.values[field] ?? "")} ranges={RANGES} />
          )} />
      </section>

      <section aria-labelledby="history-title">
        <h2 id="history-title" className="mb-4">History</h2>
        <Timeline files={files} changes={house.changes} decisions={found.decisions} rowIds={house.rowIds} />
      </section>
    </>
  );
}

function Notes({ house }: { house: House }) {
  const questions = house.status === "rejected" ? [] : house.questions.map(questionNote);
  const notes = [...questions, ...house.notices, ...house.flags];
  if (notes.length === 0) return null;
  return (
    <ul className="flex max-w-3xl flex-col gap-2 rounded-xl bg-waiting-soft p-4">
      {notes.map((note) => <li key={note} className="flex gap-2"><Icon name="warning" className="mt-0.5 size-5 text-waiting-ink" /> {note}</li>)}
    </ul>
  );
}

/** Puts each original row under the accepted import it came from. */
function groupByFile(rows: HouseRow[], imports: Awaited<ReturnType<typeof listImports>>): TimelineFile[] {
  return imports.toReversed().flatMap((item) => {
    if (item.status !== "accepted" || !item.acceptedAt) return [];
    const own: OriginalRow[] = rows.filter((row) => row.importId === item.id).map((row) => ({ ...row, matches: item.matches }));
    return own.length === 0 ? [] : { id: item.id, fileName: item.fileName, acceptedAt: item.acceptedAt.toISOString(), rows: own };
  });
}
