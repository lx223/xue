// UK coins (1p–£2) and notes (£5–£50), drawn to relative size. Values are pence.
import { formatPence, totalStyle, type MoneyStyle } from "../core/grader/money";

const COIN: Record<number, { d: number; fill: string; rim: string; sides?: number; ink?: string; inner?: string }> = {
  1: { d: 20.3, fill: "#d97745", rim: "#9a4a22" },
  2: { d: 25.9, fill: "#d97745", rim: "#9a4a22" },
  5: { d: 18, fill: "#d9dde3", rim: "#8b939e" },
  10: { d: 24.5, fill: "#d9dde3", rim: "#8b939e" },
  20: { d: 21.4, fill: "#d9dde3", rim: "#8b939e", sides: 7 },
  50: { d: 27.3, fill: "#d9dde3", rim: "#8b939e", sides: 7 },
  100: { d: 23.4, fill: "#e8c55a", rim: "#a8841f", sides: 12, inner: "#d9dde3" },
  200: { d: 28.4, fill: "#d9dde3", rim: "#8b939e", inner: "#e8c55a" },
};
const NOTE: Record<number, string> = { 500: "#5eb5a6", 1000: "#e08a3c", 2000: "#8a6cc4", 5000: "#d2504f" };

export const isCoin = (p: number) => p in COIN;
export const moneyLabel = formatPence;

const polygon = (sides: number, r: number, cx: number, cy: number) =>
  Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(" ");

/** One coin or note as its own small SVG (scale: 1 mm = 3 units). */
export function MoneySVG({ value, size = 1 }: { value: number; size?: number }) {
  const note = NOTE[value];
  if (note) {
    const w = 150 * size;
    const h = 80 * size;
    return (
      <svg viewBox="0 0 150 80" width={w} height={h} role="img" aria-label={`${formatPence(value)} note`} className="v-money">
        <rect x={2} y={2} width={146} height={76} rx={8} fill={note} stroke="#00000040" strokeWidth={3} />
        <circle cx={112} cy={40} r={22} fill="#ffffff55" />
        <text x={14} y={30} fontSize={24} fontWeight={900} fill="#fff">
          {formatPence(value)}
        </text>
        <text x={14} y={66} fontSize={13} fontWeight={800} fill="#ffffffcc">
          BANK OF ENGLAND
        </text>
      </svg>
    );
  }
  const c = COIN[value] ?? COIN[1];
  const r = c.d * 1.5;
  const box = r * 2 + 8;
  const cx = box / 2;
  const label = formatPence(value);
  const shape = (rr: number, fill: string, stroke: string, sw: number) =>
    c.sides ? (
      <polygon points={polygon(c.sides, rr, cx, cx)} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
    ) : (
      <circle cx={cx} cy={cx} r={rr} fill={fill} stroke={stroke} strokeWidth={sw} />
    );
  return (
    <svg viewBox={`0 0 ${box} ${box}`} width={box * size * 1.25} height={box * size * 1.25} role="img" aria-label={`${label} coin`} className="v-money">
      {shape(r, c.fill, c.rim, 3)}
      {c.inner && <circle cx={cx} cy={cx} r={r * 0.68} fill={c.inner} stroke={c.rim} strokeWidth={1.5} />}
      <text x={cx} y={cx + r * 0.22} textAnchor="middle" fontSize={label.length > 2 ? r * 0.62 : r * 0.72} fontWeight={900} fill={c.ink ?? "#1f2937"}>
        {label}
      </text>
    </svg>
  );
}

export function CoinsView({ coins, total }: { coins: number[]; total?: boolean | MoneyStyle }) {
  const style = totalStyle(total);
  return (
    <div className="visual v-coins" aria-label={`coins: ${coins.map((c) => formatPence(c)).join(", ")}`}>
      <div className="v-coins-row">
        {coins.map((c, i) => (
          <MoneySVG key={i} value={c} />
        ))}
      </div>
      {style && <div className="v-coins-total">{formatPence(coins.reduce((a, b) => a + b, 0), style)}</div>}
    </div>
  );
}
