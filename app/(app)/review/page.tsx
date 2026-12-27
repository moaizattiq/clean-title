import type { Metadata } from "next";
import Link from "next/link";
import { toMapHouse } from "@/components/describe";
import { Downloads } from "@/components/downloads";
import { LotMap } from "@/components/lot-map";
import { ReviewQueue } from "@/components/review/review-queue";
import { isOpen, type Ranges, type ReviewHouse } from "@/components/review/types";
import { getDb } from "@/db";
import { count } from "@/lib/format";
import { PRICE_RANGE, SIZE_RANGE } from "@/lib/rules/clean";
import type { AskField, House } from "@/lib/rules/types";
import { requireUser } from "@/lib/server/session";
import { loadWorkspace } from "@/lib/server/workspace";

export const metadata: Metadata = { title: "Review" };

const RANGES: Ranges = { list_price: PRICE_RANGE, sqft: SIZE_RANGE };
const ORDER: AskField[] = ["list_price", "sqft", "zip", "city"];

/** Decided houses first, then prices, and within each field the houses with a real choice come first. */
function rank(house: House) {
  if (!isOpen(house)) return -1;
  const [{ field, reason }] = house.questions;
  return ORDER.indexOf(field) * 2 + (reason === "disagree" || reason === "later_change" ? 0 : 1);
}

const wasDecided = (house: House) => house.changes.some((change) => change.rule === "person");

const forReview = ({ key, address, city, state, status, values, rowIds, questions }: House): ReviewHouse =>
  ({ key, address, city, state, status, values, rowIds, questions });

export default async function ReviewPage({ searchParams }: PageProps<"/review">) {
  const user = await requireUser();
  const { house: start } = await searchParams;
  const { houses } = await loadWorkspace(getDb(), user.id);
  const queue = houses.filter((house) => isOpen(house) || wasDecided(house)).sort((a, b) => rank(a) - rank(b));

  if (houses.length === 0) {
    return (
      <div className="flex max-w-prose flex-col items-start gap-4">
        <h1>Nothing to review yet</h1>
        <p className="text-lg text-muted">Accept a file first. Houses with a missing or doubtful price or size will wait for you here.</p>
        <Link href="/imports" className="button">Go to imports</Link>
      </div>
    );
  }

  if (!queue.some(isOpen)) {
    const ready = houses.filter((house) => house.status === "ready").length;
    const rejected = houses.filter((house) => house.status === "rejected").length;
    return (
      <>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1>Every house is decided</h1>
            <p className="mt-2 text-lg text-muted">
              {count(ready, "house is", "houses are")} ready to export{rejected > 0 && `, and you rejected ${rejected}`}.
            </p>
          </div>
          <Downloads main />
        </div>
        <LotMap title="Every house in your list" houses={houses.map(toMapHouse)} canOpen />
      </>
    );
  }

  return <ReviewQueue houses={queue.map(forReview)} start={typeof start === "string" ? start : null} ranges={RANGES} />;
}
