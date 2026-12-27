import { House, WorkSign, type HouseType } from "./roof";
import type { LotStatus } from "./lot";

type Props = { status: LotStatus; type: HouseType; seed: number; className?: string; /** For a strip much wider than tall: shows the whole height and more neighbors. */ wide?: boolean };

const TYPES: HouseType[] = ["S", "D", "S", "T", "S", "S", "D"];

/** One house on its street, seen from above, with quiet neighbors on both sides. */
export function Scene({ status, type, seed, className = "", wide = false }: Props) {
  return (
    <svg viewBox="0 0 360 132" preserveAspectRatio={`xMidYMid ${wide ? "meet" : "slice"}`} aria-hidden className={className}>
      <rect x="-800" y="-200" width="1960" height="600" fill="#a9d1b1" />
      <path d="M-800 97H1160" stroke="#eef3ef" strokeWidth="36" /><path d="M-800 97H1160" stroke="#aebcb3" strokeWidth="26" />
      <path d="M-800 97H1160" stroke="#fff" strokeWidth="1.6" strokeDasharray="10 10" strokeDashoffset="4" />
      {Array.from({ length: 25 }, (_, i) => i - 12).map((i) => {
        const x = 145 + i * 74, n = (seed + (i + 12) * 13) % 7;
        return (
          <g key={i}>
            {i !== 0 && (
              <g transform={`translate(${x} 7) scale(1.75)`} opacity="0.55">
                <rect width="40" height="40" rx="2" fill="#6cae7b" /><House type={TYPES[n]} seed={n * 3 + i + 12} />
              </g>
            )}
            <g transform={`translate(${x + 70} 187) rotate(180) scale(1.75)`} opacity="0.55">
              <rect width="40" height="40" rx="2" fill="#6cae7b" /><House type={TYPES[(n + 3) % 7]} seed={n + i + 9} />
            </g>
          </g>
        );
      })}
      <g transform="translate(145 7) scale(1.75)">
        <rect x="-1.6" y="-1.6" width="43.2" height="43.2" rx="3.4" fill="#fff" />
        <rect width="40" height="40" rx="2" fill={status === "waiting" ? "#dc5a00" : status === "rejected" ? "#dfe7e1" : "#3b8f52"} />
        {status === "waiting" && <WorkSign />}
        {(status === "ready" || status === "change") && <House type={type} seed={seed} />}
        {status === "rejected" && <path d="M8 32 32 8M8 8l24 24" stroke="#66756c" strokeWidth="3.5" strokeLinecap="round" />}
      </g>
      {status === "change" && <g transform="translate(196 52) scale(.8)"><rect x="3" y="3" width="34" height="34" rx="2" fill="#dc5a00" transform="rotate(45 20 20)" /><WorkSign /></g>}
    </svg>
  );
}
