// "a rows of b" drawn with the child's own theme items, so 3 × 4 is something to see before it is something to remember.
import type { ThemeShape } from "../../core/content/types";
import type { Fact } from "../../core/tables/facts";
import { C } from "../../visuals/palette";
import { ThemeItem } from "../../visuals/shapes";

const SIZE = 46;
const GAP = 10;
const PAD = 12;
const TOTAL_WIDTH = 74;

/** `totals` counts up beside the rows (4, 8, 12). Leave it off when the child still has to find the answer. */
export function ArrayPicture({ fact: { a, b }, shape, totals = false }: { fact: Fact; shape: ThemeShape; totals?: boolean }) {
  const step = SIZE + GAP;
  const width = PAD * 2 + b * step - GAP + (totals ? TOTAL_WIDTH : 0);
  const height = PAD * 2 + a * step - GAP;
  return (
    <svg className={`tt-array ${totals ? "counting" : ""}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${a} ${a === 1 ? "row" : "rows"} of ${b}`}>
      {Array.from({ length: a }, (_, r) => {
        const y = PAD + r * step;
        return (
          <g key={r} className="tt-array-row" style={{ animationDelay: `${r * 0.35}s` }}>
            {Array.from({ length: b }, (_, c) => (
              <ThemeItem key={c} shape={shape} x={PAD + c * step} y={y} s={SIZE} />
            ))}
            {totals && (
              <text x={width - PAD} y={y + SIZE / 2} textAnchor="end" dominantBaseline="central" fontSize={34} fontWeight={900} fill={r === a - 1 ? C.good : C.soft}>
                {(r + 1) * b}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
