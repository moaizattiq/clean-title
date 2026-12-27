import Link from "next/link";
import { questionNote } from "@/components/describe";
import { LOT_WORDS, Lot, lotStatus } from "@/components/lot";
import { houseType, seedOf } from "@/components/roof";
import { formatValue, houseHref } from "@/lib/format";
import type { House } from "@/lib/rules/types";

export function HouseList({ houses }: { houses: House[] }) {
  return (
    <table className="block w-full text-left md:table">
      <thead className="sr-only md:not-sr-only">
        <tr className="border-b border-edge text-sm text-muted">
          <th className="py-2 pr-4 font-medium">House</th>
          <th className="px-4 text-right font-medium">Price</th>
          <th className="px-4 text-right font-medium">Size</th>
          <th className="px-4 text-right font-medium">Beds</th>
          <th className="px-4 text-right font-medium">Baths</th>
          <th className="pl-8 font-medium">Status</th>
        </tr>
      </thead>
      <tbody className="block border-t border-line md:table-row-group md:border-0">
        {houses.map((house) => <Row key={house.key} house={house} />)}
      </tbody>
    </table>
  );
}

function Row({ house }: { house: House }) {
  const notes = house.status === "rejected" ? [] : [...house.questions.map(questionNote), ...house.flags];
  return (
    <tr className="relative grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-b border-line py-3 hover:bg-ground md:table-row">
      <th scope="row" className="grid grid-cols-[auto_1fr] font-normal md:py-3.5 md:pr-4">
        <Lot status={lotStatus(house)} type={houseType(house.values.property_type)} seed={seedOf(house.key)} className="row-span-2 mr-4 size-11 self-center" />
        <Link href={houseHref(house.key)} className="self-end text-lg leading-snug font-semibold underline decoration-line underline-offset-4 after:absolute after:inset-0">{house.address}</Link>
        <span className="text-sm text-muted">{house.city}, {house.state} {house.values.zip}</span>
      </th>
      <Value field="list_price" value={house.values.list_price} strong />
      <Value field="sqft" value={house.values.sqft} />
      <Value field="beds" value={house.values.beds} />
      <Value field="baths" value={house.values.baths} />
      <td className="col-span-2 pl-15 text-sm md:pl-8">
        <span className={`font-semibold ${lotStatus(house) === "ready" ? "text-ready" : lotStatus(house) === "rejected" ? "text-muted" : "text-waiting-ink"}`}>{LOT_WORDS[lotStatus(house)]}</span>
        {notes.length > 0 && <span className="block text-muted">{notes.join(". ")}</span>}
      </td>
    </tr>
  );
}

function Value({ field, value, strong = false }: { field: string; value: number | null; strong?: boolean }) {
  return (
    <td className={`text-right md:px-4 ${strong ? "text-lg font-semibold" : "hidden md:table-cell"}`}>
      {value === null ? <span className="font-normal text-muted">None</span> : formatValue(field, value)}
    </td>
  );
}
