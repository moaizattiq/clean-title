import type { CSSProperties } from "react";
import { House, WorkSign } from "@/components/roof";
import { TOWN_HOUSES } from "./town-houses";

const LOT = 42, STREET = 36, PER_ROW = 5, ACROSS = 2, DOWN = 6;
const BLOCK_W = LOT * PER_ROW, BLOCK_H = LOT * 2;
const WIDTH = ACROSS * (BLOCK_W + STREET), HEIGHT = DOWN * (BLOCK_H + STREET);

const HOUSES = TOWN_HOUSES.map((house, i) => {
  const block = Math.floor(i / (PER_ROW * 2)), spot = i % (PER_ROW * 2), top = spot < PER_ROW;
  return {
    ...house, i, top,
    x: (block % ACROSS) * (BLOCK_W + STREET) + STREET / 2 + (spot % PER_ROW) * LOT + 1,
    y: Math.floor(block / ACROSS) * (BLOCK_H + STREET) + STREET / 2 + (top ? 0 : LOT) + 1,
  };
});

const COLUMNS = Array.from({ length: ACROSS + 5 }, (_, i) => (i - 2) * (BLOCK_W + STREET));
const ROWS = Array.from({ length: DOWN + 5 }, (_, i) => (i - 2) * (BLOCK_H + STREET));

/** Trees in the empty blocks around the town, in a loose pattern that never changes. */
const TREES = COLUMNS.flatMap((left, c) => ROWS.flatMap((top, r) => {
  if (left >= 0 && left < WIDTH && top >= 0 && top < HEIGHT) return [];
  return Array.from({ length: 9 }, (_, i) => {
    const n = (c * 37 + r * 91 + i * 53) % 101;
    return { x: left + STREET / 2 + 14 + ((n * 47) % (BLOCK_W - 28)), y: top + STREET / 2 + 12 + ((n * 29) % (BLOCK_H - 24)), size: 7 + (n % 7) };
  });
}));

/** The whole sample file as a town from above: 187 rows fly in and become 120 houses. */
export function Town({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <rect x="-600" y="-600" width={WIDTH + 1200} height={HEIGHT + 1200} fill="#8fc49a" />
      <g transform={`rotate(-9 ${WIDTH / 2} ${HEIGHT / 2})`}>
        {COLUMNS.map((x) => <path key={x} d={`M${x} -500V${HEIGHT + 500}`} stroke="#eef3ef" strokeWidth={STREET} />)}
        {ROWS.map((y) => <path key={y} d={`M-600 ${y}H${WIDTH + 600}`} stroke="#eef3ef" strokeWidth={STREET} />)}
        {COLUMNS.map((x) => <path key={x} d={`M${x} -500V${HEIGHT + 500}`} stroke="#aebcb3" strokeWidth={STREET - 9} />)}
        {ROWS.map((y) => <path key={y} d={`M-600 ${y}H${WIDTH + 600}`} stroke="#aebcb3" strokeWidth={STREET - 9} />)}
        {COLUMNS.flatMap((x) => ROWS.map((y) => (
          <path key={`${x}:${y}`} d={`M${x + 30} ${y}h${BLOCK_W - 24}M${x} ${y + 30}v${BLOCK_H - 24}`} stroke="#fff" strokeWidth="1.6" strokeDasharray="9 9" />
        )))}
        {TREES.map(({ x, y, size }, i) => (
          <g key={i}>
            <circle cx={x + 2.5} cy={y + 3} r={size} fill="#2c6b41" opacity="0.35" />
            <circle cx={x} cy={y} r={size} fill="#357f4d" /><circle cx={x - size * 0.22} cy={y - size * 0.22} r={size * 0.6} fill="#46965f" />
          </g>
        ))}
        {HOUSES.map(({ i, x, y, top, type, waiting }) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect width="40" height="40" rx="2.5" fill="#cddccf" />
            <g className="town-house" style={turn(i)}>
              <rect width="40" height="40" rx="2.5" fill={waiting ? "#dc5a00" : i % 3 ? "#3b8f52" : "#48a05f"} />
              {waiting ? <WorkSign /> : <g transform={top ? "rotate(180 20 20)" : undefined}><House type={type} seed={i * 7 + 3} /></g>}
            </g>
          </g>
        ))}
        {HOUSES.flatMap(({ i, x, y, rows }) => Array.from({ length: rows }, (_, row) => (
          <g key={`${i}:${row}`} transform={`translate(${x + 1} ${y + 14 + row * 3})`}>
            <g className="town-row" style={{ ...turn(i), "--x": `${-260 - x - row * 60}px`, "--y": `${HEIGHT / 2 - y + ((i * 37 + row * 91) % 260) - 130}px` } as CSSProperties}>
              <rect width="38" height="9" rx="1.5" fill="#fff" /><path d="M4 4.5h11M19 4.5h6M29 4.5h5" stroke="#75857b" strokeWidth="1.8" />
            </g>
          </g>
        )))}
      </g>
    </svg>
  );
}

/** Houses take their turn from the top of the town to the bottom. */
const turn = (i: number) => ({ "--delay": `${200 + i * 13}ms` }) as CSSProperties;
