import Link from "next/link";
import { lotStatus } from "@/components/lot";
import { houseType, seedOf } from "@/components/roof";
import { Scene } from "@/components/scene";
import { FIELD_LABELS, count, formatValue, houseHref } from "@/lib/format";
import type { HouseField } from "@/lib/rules/types";
import type { ReviewHouse } from "./types";

const FACTS: HouseField[] = ["property_type", "list_price", "arv_estimate", "sqft", "beds", "baths", "year_built", "listed_date"];

/** What else we know, to help a person judge the value in question. */
export function HouseFacts({ house }: { house: ReviewHouse }) {
  const asked = house.questions.map((question) => question.field as string);
  const facts = FACTS.filter((field) => !asked.includes(field) && house.values[field] !== null);
  return (
    <aside aria-label="About this house" className="self-start overflow-hidden rounded-2xl bg-ground">
      <Scene status={lotStatus(house)} type={houseType(house.values.property_type)} seed={seedOf(house.key)} className="h-36 w-full" />
      <div className="p-6">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
        {facts.map((field) => (
          <div key={field}>
            <dt className="text-sm text-muted">{FIELD_LABELS[field]}</dt>
            <dd className="font-semibold">{formatValue(field, house.values[field]!)}</dd>
          </div>
        ))}
      </dl>
      {facts.includes("arv_estimate") && <p className="mt-3 text-sm text-muted">ARV is the estimated value after repairs.</p>}
      <Link href={houseHref(house.key)} className="link mt-2 flex min-h-11 w-fit items-center">
        See {house.rowIds.length === 1 ? "the original row" : `all ${count(house.rowIds.length, "original row")}`}
      </Link>
      </div>
    </aside>
  );
}
