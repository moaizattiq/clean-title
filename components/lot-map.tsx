"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties } from "react";
import { formatNumber, houseHref } from "@/lib/format";
import { useArrived } from "./use-arrived";
import { LOT_WORDS, Lot, LotLabel, type LotStatus } from "./lot";

export type MapHouse = { key: string; address: string; city: string; state: string; status: LotStatus; rows: number; decided: boolean; note: string };

const STATUSES: LotStatus[] = ["ready", "waiting", "change", "rejected"];

type Props = {
  houses: MapHouse[];
  title: string;
  canOpen: boolean;
  /** "gather" flies every row into its house. "celebrate" sends a wave over the finished map. */
  motion?: "gather" | "celebrate";
};

/** Every house as one square, grouped by city like blocks on a street map. Arrow keys move between houses. */
export function LotMap({ houses, title, canOpen, motion }: Props) {
  const name = useId();
  const arrived = useArrived();
  const [picked, setPicked] = useState<MapHouse | null>(null);
  const blocks = [...Map.groupBy(houses, (house) => `${house.city}, ${house.state}`)].sort((a, b) => b[1].length - a[1].length);
  const byStatus = Map.groupBy(houses, (house) => house.status);
  const small = houses.length > 600;
  const moves = arrived && !small ? motion : undefined;
  const place = new Map(blocks.flatMap(([, lots]) => lots).map((house, i) => [house.key, i / houses.length]));

  return (
    <div className="@container flex flex-col gap-4 overflow-clip rounded-lg bg-ground p-4 sm:p-6">
      <fieldset className="contents">
        <legend className="sr-only">{title}. Use the arrow keys to move between houses.</legend>
        <div className={`flex flex-wrap gap-x-7 gap-y-5 ${small ? "-m-1 max-h-[70dvh] overflow-y-auto p-1" : ""}`}>
          {blocks.map(([city, lots]) => (
            <div key={city} style={{ "--block": blockWidth(lots.length, small) } as CSSProperties}
              className={lots.length > 12 ? "w-full @md:w-auto @md:max-w-(--block)" : "max-w-(--block)"}>
              <p className="mb-1.5 text-sm font-medium whitespace-nowrap">
                {city} <span className="font-normal text-muted">{formatNumber(lots.length)}</span>
              </p>
              <div className="flex flex-wrap gap-1">
                {lots.map((house) => (
                  <label key={house.key} title={house.address}
                    className="relative flex cursor-pointer rounded-[3px] outline-offset-2 outline-ink hover:outline-2 has-checked:outline-3 has-focus-visible:outline-3">
                    <input type="radio" name={name} value={house.key} className="absolute inset-0 size-full cursor-pointer appearance-none outline-none"
                      aria-label={`${house.address}, ${house.city}. ${LOT_WORDS[house.status]}`}
                      checked={picked?.key === house.key} onChange={() => setPicked(house)} />
                    {moves === "gather" && <Rows count={house.rows} place={place.get(house.key)!} />}
                    <Lot status={house.status} className={`${small ? "size-3" : "size-7"} ${lotMotion(moves, house)}`} style={delay(place.get(house.key)!)} />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-4">
        {picked ? (
          <>
            <p aria-live="polite">
              <span className="font-semibold">{picked.address}, {picked.city}</span>
              <span className="block text-sm text-muted">{LOT_WORDS[picked.status]}{picked.note && `. ${picked.note}`}</span>
            </p>
            {canOpen && <Link href={houseHref(picked.key)} className="link flex min-h-11 items-center">Open this house</Link>}
          </>
        ) : (
          <>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {STATUSES.flatMap((status) => byStatus.has(status) ? (
                <li key={status} className="flex items-center gap-2"><LotLabel status={status} /> {formatNumber(byStatus.get(status)!.length)}</li>
              ) : [])}
            </ul>
            <p className="text-sm text-muted">Pick a square to see the house.</p>
          </>
        )}
      </div>
    </div>
  );
}

function lotMotion(motion: Props["motion"], { status, decided }: MapHouse) {
  if (motion === "gather") return "house-forms";
  if (motion === "celebrate" && status === "ready") return decided ? "celebrate was-waiting" : "celebrate";
  return "";
}

/** Houses take their turn from the first block to the last, so the map fills in about a second. */
const delay = (place: number) => ({ "--delay": `${Math.round(place * 550)}ms` }) as CSSProperties;

/** The rows of the file that became this house. They fly in from different sides and join. */
function Rows({ count, place }: { count: number; place: number }) {
  return Array.from({ length: Math.min(count, 5) }, (_, i) => {
    const angle = place * 90 + i * 2.4;
    const start = { "--x": `${Math.round(Math.cos(angle) * 110)}px`, "--y": `${Math.round(Math.sin(angle) * 70)}px` } as CSSProperties;
    return <span key={i} aria-hidden style={{ ...delay(place), ...start }} className="row-gathers pointer-events-none absolute top-[42%] -left-1/2 z-1 h-1 w-14 rounded-full bg-edge" />;
  });
}

/** A little wider than tall, with as few gaps in the last line as possible. */
function blockWidth(houses: number, small: boolean) {
  const start = Math.ceil(Math.sqrt(houses * (small ? 3 : 1.5)));
  const gaps = (columns: number) => (columns - (houses % columns)) % columns;
  const columns = [0, 1, 2, 3].map((extra) => start + extra).reduce((best, next) => (gaps(next) < gaps(best) ? next : best));
  return `max(${columns * (small ? 16 : 32) - 4}px, 8.5rem)`;
}
