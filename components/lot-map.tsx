"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties } from "react";
import { formatNumber, houseHref } from "@/lib/format";
import { useArrived } from "./use-arrived";
import { LOT_WORDS, Lot, LotLabel, type LotStatus } from "./lot";
import type { HouseType } from "./roof";

export type MapHouse = { key: string; address: string; city: string; state: string; status: LotStatus; type: HouseType; seed: number; rows: number; decided: boolean; note: string };

/** The space for one lot with its gap, and the size that fits it. */
const LOT_SIZES: Record<number, string> = { 16: "size-3", 40: "size-9", 56: "size-13" };
const STATUSES: LotStatus[] = ["ready", "waiting", "change", "rejected"];

type Props = {
  houses: MapHouse[];
  title: string;
  canOpen: boolean;
  /** "gather" flies every row into its house. "celebrate" sends a wave over the finished map. */
  motion?: "gather" | "celebrate";
};

/** The whole list as a town from above. Each city is a block with its own street sign. Arrow keys move between houses. */
export function LotMap({ houses, title, canOpen, motion }: Props) {
  const name = useId();
  const arrived = useArrived();
  const [picked, setPicked] = useState<MapHouse | null>(null);
  const blocks = [...Map.groupBy(houses, (house) => `${house.city}, ${house.state}`)].sort((a, b) => b[1].length - a[1].length);
  const byStatus = Map.groupBy(houses, (house) => house.status);
  const small = houses.length > 600;
  const cell = small ? 16 : houses.length <= 60 ? 56 : 40;
  const moves = arrived && !small ? motion : undefined;
  const place = new Map(blocks.flatMap(([, lots]) => lots).map((house, i) => [house.key, i / houses.length]));

  return (
    <div className="@container flex flex-col justify-between gap-6 overflow-clip rounded-2xl bg-street p-4 sm:p-7">
      <fieldset className="contents">
        <legend className="sr-only">{title}. Use the arrow keys to move between houses.</legend>
        <div className={`flex flex-wrap gap-x-5 gap-y-6 sm:gap-x-7 ${small ? "-m-1 max-h-[70dvh] overflow-y-auto p-1" : ""}`}>
          {blocks.map(([city, lots]) => (
            <div key={city} style={{ "--block": blockWidth(lots.length, cell) } as CSSProperties}
              className={lots.length > 12 ? "w-full @md:w-auto @md:max-w-(--block)" : "max-w-(--block)"}>
              <p className="street-sign mb-1.5">{city} <span className="font-semibold text-sign-soft">{formatNumber(lots.length)}</span></p>
              <div className="flex flex-wrap gap-1 rounded-lg bg-white p-1.5">
                {lots.map((house) => (
                  <label key={house.key} title={house.address}
                    className="relative flex cursor-pointer rounded-[14%] outline-offset-1 outline-ink transition-transform hover:z-2 hover:scale-115 hover:outline-2 has-checked:z-2 has-checked:scale-115 has-checked:outline-3 has-focus-visible:outline-3">
                    <input type="radio" name={name} value={house.key} className="absolute inset-0 size-full cursor-pointer appearance-none outline-none"
                      aria-label={`${house.address}, ${house.city}. ${LOT_WORDS[house.status]}`}
                      checked={picked?.key === house.key} onChange={() => setPicked(house)} />
                    {moves === "gather" && <Rows count={house.rows} place={place.get(house.key)!} />}
                    <Lot status={house.status} type={house.type} seed={house.seed} className={`${LOT_SIZES[cell]} ${lotMotion(moves, house)}`} style={delay(place.get(house.key)!)} />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-edge/40 pt-4">
        {picked ? (
          <>
            <p aria-live="polite" className="grid grid-cols-[auto_1fr] gap-x-3">
              <Lot status={picked.status} type={picked.type} seed={picked.seed} className="row-span-2 size-12" />
              <span className="self-end font-semibold">{picked.address}, {picked.city}</span>
              <span className="text-sm text-muted">{LOT_WORDS[picked.status]}{picked.note && `. ${picked.note}`}</span>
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
            <p className="text-sm text-muted">Pick a lot to see the house.</p>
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
    return <span key={i} aria-hidden style={{ ...delay(place), ...start }} className="row-gathers pointer-events-none absolute top-[42%] -left-1/3 z-1 h-1.5 w-14 rounded-full bg-sign" />;
  });
}

/** A little wider than tall, with as few gaps in the last line as possible. */
function blockWidth(houses: number, cell: number) {
  const start = Math.ceil(Math.sqrt(houses * (cell === 16 ? 3 : 1.5)));
  const gaps = (columns: number) => (columns - (houses % columns)) % columns;
  const columns = [0, 1, 2, 3].map((extra) => start + extra).reduce((best, next) => (gaps(next) < gaps(best) ? next : best));
  return `max(${columns * cell + 8}px, 10.5rem)`;
}
