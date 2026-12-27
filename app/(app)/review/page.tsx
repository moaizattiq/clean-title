import Link from "next/link";
import { ReviewQueue } from "@/components/review-queue";
import { getDb } from "@/db";
import type { AskField, House } from "@/lib/rules/types";
import { requireUser } from "@/lib/server/session";
import { loadWorkspace } from "@/lib/server/workspace";

const ORDER: AskField[] = ["list_price", "sqft", "zip", "city"];
const rank = (house: House) => ORDER.indexOf(house.questions[0].field);

export default async function ReviewPage() {
  const user = await requireUser();
  const { houses, stats } = await loadWorkspace(getDb(), user.id);
  const waiting = houses.filter((house) => house.status === "waiting").sort((a, b) => rank(a) - rank(b));

  return (
    <>
      <h1 className="text-3xl font-bold">Review</h1>
      {houses.length === 0 ? (
        <p>There is nothing to review yet. <Link href="/imports" className="underline">Import a file first.</Link></p>
      ) : waiting.length === 0 ? (
        <p>Every house is decided. <Link href="/imports" className="underline">Download your clean list.</Link></p>
      ) : (
        <>
          <p className="text-muted">{stats.waiting - waiting.length} of {stats.waiting} decided</p>
          <ReviewQueue houses={waiting} />
        </>
      )}
    </>
  );
}
