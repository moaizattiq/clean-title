import type { CSSProperties } from "react";
import type { House as HouseData } from "@/lib/rules/types";
import { House, WorkSign, type HouseType } from "./roof";

export type LotStatus = HouseData["status"] | "change";

export const LOT_WORDS: Record<LotStatus, string> = {
  ready: "Ready", waiting: "Waiting for you", rejected: "Rejected", change: "Ready, with a change to check",
};

const LOOK: Record<LotStatus, string> = {
  ready: "bg-lawn", waiting: "bg-waiting", rejected: "border-2 border-rejected bg-white", change: "bg-lawn",
};

export const lotStatus = (house: Pick<HouseData, "status" | "questions">): LotStatus =>
  house.status === "ready" && house.questions.length > 0 ? "change" : house.status;

type Props = { status: LotStatus; type?: HouseType; seed?: number; className?: string; style?: CSSProperties };

/** One house on the map, from above. Each status has its own drawing as well as its own color. */
export function Lot({ status, type = "S", seed = 1, className = "size-5", style }: Props) {
  const built = status === "ready" || status === "change";
  return (
    <span aria-hidden style={style} className={`relative inline-flex shrink-0 overflow-hidden rounded-[14%] ${built && seed % 3 === 0 ? "bg-lawn-light" : LOOK[status]} ${className}`}>
      <svg viewBox="0 0 40 40" className="size-full">
        {built && <House type={type} seed={seed} />}
        {status === "waiting" && <WorkSign />}
        {status === "rejected" && <path d="M4 36 36 4M4 16 16 4M24 36l12-12" stroke="#66756c" strokeWidth="3" />}
        {status === "change" && <><circle cx="31" cy="31" r="12" className="fill-lawn" /><path d="m30 19 11 11-11 11-11-11Z" className="fill-waiting" stroke="#fff" strokeWidth="2" /></>}
      </svg>
    </span>
  );
}

export function LotLabel({ status }: { status: LotStatus }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold">
      <Lot status={status} className="size-5" /> {LOT_WORDS[status]}
    </span>
  );
}
