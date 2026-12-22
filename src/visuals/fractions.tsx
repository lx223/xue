// Fraction shapes (rectangle strips, circles, bars, grids such as a 100-square) and fraction walls.
// FractionShapeSVG takes an optional onToggle so shade-fraction can make each part tappable.
import { C } from "./palette";

export type FractionShape = "rect" | "circle" | "bar" | "grid";

/** Grid layout for `parts`: explicit rows, else the squarest factorisation (100 → 10 × 10). */
export function gridDims(parts: number, rows?: number): { rows: number; cols: number } {
  if (rows && parts % rows === 0) return { rows, cols: parts / rows };
  let r = Math.floor(Math.sqrt(parts));
  while (r > 1 && parts % r) r--;
  return { rows: r, cols: parts / r };
}

export interface PartGeom {
  d: string; // SVG path
}

export function fractionParts(shape: FractionShape, parts: number, rows?: number): { w: number; h: number; parts: PartGeom[] } {
  if (shape === "circle") {
    const R = 140;
    const cx = 150;
    if (parts === 1) return { w: 300, h: 300, parts: [{ d: `M ${cx - R} ${cx} a ${R} ${R} 0 1 0 ${2 * R} 0 a ${R} ${R} 0 1 0 ${-2 * R} 0` }] };
    return {
      w: 300,
      h: 300,
      parts: Array.from({ length: parts }, (_, i) => {
        const a0 = (i / parts) * Math.PI * 2 - Math.PI / 2;
        const a1 = ((i + 1) / parts) * Math.PI * 2 - Math.PI / 2;
        const large = a1 - a0 > Math.PI ? 1 : 0;
        return {
          d: `M ${cx} ${cx} L ${cx + R * Math.cos(a0)} ${cx + R * Math.sin(a0)} A ${R} ${R} 0 ${large} 1 ${cx + R * Math.cos(a1)} ${cx + R * Math.sin(a1)} Z`,
        };
      }),
    };
  }
  const { rows: r, cols: c } = shape === "grid" ? gridDims(parts, rows) : shape === "bar" ? { rows: 1, cols: parts } : gridDims(parts, rows ?? 1);
  const W = shape === "bar" ? 600 : Math.max(240, Math.min(480, c * 60));
  const cw = W / c;
  const ch = shape === "bar" ? 90 : shape === "grid" ? cw : Math.min(Math.max(cw, 70), 110);
  const H = ch * r;
  return {
    w: W + 8,
    h: H + 8,
    parts: Array.from({ length: parts }, (_, i) => {
      const x = 4 + (i % c) * cw;
      const y = 4 + Math.floor(i / c) * ch;
      return { d: `M ${x} ${y} h ${cw} v ${ch} h ${-cw} Z` };
    }),
  };
}

export function FractionShapeSVG({
  shape = "rect",
  parts,
  rows,
  shaded,
  onToggle,
  locked = [],
}: {
  shape?: FractionShape;
  parts: number;
  rows?: number;
  shaded: number | number[];
  onToggle?: (i: number) => void;
  locked?: number[];
}) {
  const g = fractionParts(shape, parts, rows);
  const on = new Set(typeof shaded === "number" ? Array.from({ length: shaded }, (_, i) => i) : shaded);
  const n = on.size;
  return (
    <svg viewBox={`0 0 ${g.w} ${g.h}`} width="100%" height="100%" role={onToggle ? "group" : "img"} aria-label={onToggle ? `shape in ${parts} equal parts` : `${n} of ${parts} equal parts shaded`}>
      {g.parts.map((p, i) => {
        const isOn = on.has(i);
        const interactive = onToggle && !locked.includes(i);
        return (
          <path
            key={i}
            d={p.d}
            fill={isOn ? C.ten : "#fff"}
            fillOpacity={isOn ? 0.85 : 1}
            stroke={C.ink}
            strokeWidth={parts > 40 ? 1.5 : 3}
            strokeLinejoin="round"
            className={interactive ? "v-part" : undefined}
            {...(interactive
              ? {
                  role: "checkbox",
                  "aria-checked": isOn,
                  "aria-label": `part ${i + 1}`,
                  tabIndex: 0,
                  onClick: () => onToggle!(i),
                  onKeyDown: (e: React.KeyboardEvent) => {
                    if (e.key === " " || e.key === "Enter") {
                      e.preventDefault();
                      onToggle!(i);
                    }
                  },
                }
              : {})}
          />
        );
      })}
    </svg>
  );
}

export function FractionWallSVG({ rows, shaded = [], labels = true }: { rows: number[]; shaded?: number[]; labels?: boolean }) {
  const W = 720;
  const rh = 54;
  return (
    <svg viewBox={`0 0 ${W + 8} ${rows.length * rh + 8}`} width="100%" height="100%" role="img" aria-label={`fraction wall: ${rows.map((d) => `1/${d}`).join(", ")}`}>
      {rows.map((d, r) =>
        Array.from({ length: d }, (_, i) => {
          const w = W / d;
          const on = i < (shaded[r] ?? 0);
          return (
            <g key={`${r}-${i}`}>
              <rect x={4 + i * w} y={4 + r * rh} width={w} height={rh} fill={on ? C.one : r % 2 ? "#fff7ed" : "#fff"} stroke={C.ink} strokeWidth={2} />
              {labels && w >= 34 && (
                <text x={4 + i * w + w / 2} y={4 + r * rh + rh / 2 + 8} textAnchor="middle" fontSize={d > 9 ? 16 : 22} fontWeight={800} fill={C.ink}>
                  {d === 1 ? "1" : `1/${d}`}
                </text>
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
