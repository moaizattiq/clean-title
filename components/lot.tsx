import type { CSSProperties } from "react";
import type { House } from "@/lib/rules/types";

export type LotStatus = House["status"] | "change";

export const LOT_WORDS: Record<LotStatus, string> = {
  ready: "Ready", waiting: "Waiting for you", rejected: "Rejected", change: "Ready, with a change to check",
};

const LOOK: Record<LotStatus, string> = {
  ready: "bg-ready", waiting: "bg-waiting", rejected: "border-2 border-rejected bg-white", change: "bg-ready",
};

export const lotStatus = (house: Pick<House, "status" | "questions">): LotStatus =>
  house.status === "ready" && house.questions.length > 0 ? "change" : house.status;

/** One house on the map. Each status has its own shape as well as its own color. */
export function Lot({ status, className = "size-5", style }: { status: LotStatus; className?: string; style?: CSSProperties }) {
  return (
    <span aria-hidden style={style} className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[3px] ${LOOK[status]} ${className}`}>
      {status === "waiting" && <span className="size-[36%] rounded-full bg-white" />}
      {status === "rejected" && <span className="absolute h-0.5 w-[130%] -rotate-45 bg-rejected" />}
      {status === "change" && <span className="absolute right-0 bottom-0 size-1/2 rounded-tl-[3px] border-t-2 border-l-2 border-white bg-waiting" />}
    </span>
  );
}

export function LotLabel({ status }: { status: LotStatus }) {
  return (
    <span className="inline-flex items-center gap-2 font-medium">
      <Lot status={status} className="size-4" /> {LOT_WORDS[status]}
    </span>
  );
}
