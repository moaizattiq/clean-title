"use client";

import Link from "next/link";
import { useState } from "react";
import { BeforeAfter } from "@/components/before-after";
import { Lot, lotStatus } from "@/components/lot";
import { houseType, seedOf } from "@/components/roof";
import { houseHref } from "@/lib/format";
import { decideAction } from "@/lib/server/actions";
import { ReviewCard } from "./review-card";
import { isOpen, type Ranges, type ReviewHouse } from "./types";

type Props = { houses: ReviewHouse[]; start: string | null; ranges: Ranges };
type Saved = { house: ReviewHouse; from: string | null; to: string | null };

const MOST_SQUARES = 80;

/** One house at a time. The order stays the same while a person works, and skipped houses come round again. */
export function ReviewQueue({ houses, start, ranges }: Props) {
  const [order, setOrder] = useState(() => houses.map((house) => house.key));
  const [pointer, setPointer] = useState(start);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [problem, setProblem] = useState("");

  const added = houses.filter((house) => !order.includes(house.key)).map((house) => house.key);
  if (added.length > 0) setOrder([...order, ...added]);

  const byKey = new Map(houses.map((house) => [house.key, house]));
  const line = order.flatMap((key) => byKey.get(key) ?? []);
  const from = Math.max(0, line.findIndex((house) => house.key === pointer));
  const nextOpen = (index: number) => [...line.slice(index), ...line.slice(0, index)].find(isOpen);
  const house = nextOpen(from);
  if (!house) return null;

  const position = line.indexOf(house);
  const decided = line.filter((other) => !isOpen(other)).length;

  function skip() {
    setSaved(null);
    setPointer(nextOpen(position + 1)?.key ?? null);
  }

  async function bringBack(rejected: ReviewHouse) {
    const failed = await decideAction({ action: "restore", houseKey: rejected.key, rowIds: rejected.rowIds });
    setProblem(failed?.message ?? "");
    if (failed) return;
    setSaved(null);
    setPointer(rejected.key);
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h1 className="text-xl sm:text-2xl">House {position + 1} of {line.length}</h1>
          <p className="text-muted">{decided} decided</p>
        </div>
        {line.length <= MOST_SQUARES && (
          <div aria-hidden className="flex w-fit flex-wrap gap-1.5 rounded-xl bg-street p-2.5 sm:p-3">
            {line.map((other) => (
              <span key={other.key} className={`flex rounded-[14%] outline-offset-2 outline-ink ${other === house ? "outline-3" : ""}`}>
                <Lot key={lotStatus(other)} status={lotStatus(other)} type={houseType(other.values.property_type)} seed={seedOf(other.key)} className={`size-6 sm:size-10 ${other.key === saved?.house.key ? "settle" : ""}`} />
              </span>
            ))}
          </div>
        )}
      </div>

      <div role="status" className="empty:hidden">
        {saved && (
          <div className="flex min-h-11 flex-wrap items-center gap-x-4 rounded-xl bg-ground px-4 py-2">
            {saved.to === null
              ? <p>Rejected {saved.house.address}. It will not be exported.</p>
              : <p data-cross="go">Saved for {saved.house.address}: {saved.from ? <BeforeAfter from={saved.from} to={saved.to} /> : <span className="font-semibold">{saved.to}</span>}</p>}
            {saved.to === null
              ? <button className="link min-h-11 cursor-pointer" onClick={() => bringBack(saved.house)}>Bring it back</button>
              : <Link className="link flex min-h-11 items-center" href={houseHref(saved.house.key)}>Change it</Link>}
          </div>
        )}
      </div>
      <p role="alert" className="error">{problem}</p>

      <ReviewCard key={`${house.key}:${house.questions[0].field}`} house={house} ranges={ranges} onSkip={skip}
        canSkip={line.filter(isOpen).length > 1}
        onSaved={(from, to) => { setPointer(house.key); setSaved({ house, from, to }); }} moved={saved !== null || pointer !== start} />
    </div>
  );
}
