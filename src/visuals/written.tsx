// Draws a written method (src/core/items/written.ts): digits on squared-paper columns, answer lines, small exchange
// marks, crossings out, the division bracket. Used by the `written` visual, the `Written` scene (cells appear by
// step) and the `written-method` widget (answer boxes the child fills, then ✓/✗ per digit).
import type { Cell, WrittenLayout } from "../core/items/written";
import { C } from "./palette";

const CW = 64; // column width
const BIG = 80; // a row of full-size digits
const SMALL = 40; // a row holding only small marks
const PAD = 16;

export interface WrittenBox {
  r: number;
  c: number;
  value: string;
  active?: boolean;
  mark?: boolean; // true ✓, false ✗, undefined: none
  label: string;
  onTap?: () => void;
}

const PLACE = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions"];

/** Name of a column for screen readers: "tens column". */
export function columnName(layout: WrittenLayout, c: number): string {
  if (layout.method === "short-div" || layout.method === "long-div") {
    const fromRight = layout.bracket!.c1 - c;
    return fromRight >= 0 ? `${PLACE[fromRight] ?? "column"} column` : "column";
  }
  return `${PLACE[layout.cols - 1 - c] ?? "column"} column`;
}

export function WrittenSVG({
  layout,
  upTo = Infinity,
  hide = [],
  boxes = [],
  fade,
}: {
  layout: WrittenLayout;
  /** Show only cells, lines and marks up to this step (0 = the question). */
  upTo?: number;
  /** Cell kinds to leave out (e.g. the answer, while the child is answering). */
  hide?: Cell["kind"][];
  /** Answer boxes drawn over the grid (widget). */
  boxes?: WrittenBox[];
  /** Scene animation: opacity of a cell appearing at `step` (default fully shown). */
  fade?: (step: number) => number;
}) {
  const small = (r: number) => {
    const cs = layout.cells.filter((x) => x.r === r);
    const hasBox = boxes.some((b) => b.r === r);
    return !hasBox && cs.every((x) => x.small === "below" || x.small === "above"); // an empty row is small too
  };
  const heights = Array.from({ length: layout.rows }, (_, r) => (small(r) ? SMALL : BIG));
  const top = heights.map((_, r) => PAD + heights.slice(0, r).reduce((a, b) => a + b, 0));
  const W = layout.cols * CW + PAD * 2;
  const H = top[layout.rows - 1] + heights[layout.rows - 1] + PAD;
  const X = (c: number) => PAD + c * CW;
  const input = boxes.length > 0; // the widget: lines and signs are the frame for the boxes, so always drawn
  const op = (step: number) => (step > upTo ? 0 : (fade?.(step) ?? 1));
  const shown = layout.cells.filter((x) => !hide.includes(x.kind) && (x.step <= upTo || (input && x.kind === "op")));
  const before = new Set(layout.cells.filter((x) => x.small === "before").map((x) => `${x.r}:${x.c}`));
  const label = `${layout.a} ${{ add: "+", sub: "−", "short-mul": "×", "long-mul": "×", "short-div": "÷", "long-div": "÷" }[layout.method]} ${layout.b}, written method`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" role="img" aria-label={label} className="v-written-svg">
      {/* squared paper */}
      {Array.from({ length: layout.cols + 1 }, (_, c) => (
        <line key={`g${c}`} x1={X(c)} x2={X(c)} y1={PAD / 2} y2={H - PAD / 2} stroke={C.line} strokeWidth={1.5} opacity={0.5} />
      ))}
      {layout.lines.map((l, i) => (
        <line key={`l${i}`} x1={X(l.c0) + 4} x2={X(l.c1 + 1) - 4} y1={top[l.r] + heights[l.r] - 2} y2={top[l.r] + heights[l.r] - 2} stroke={C.ink} strokeWidth={4} opacity={input ? 1 : op(l.step)} />
      ))}
      {layout.bracket && (
        <path
          d={`M ${X(layout.bracket.c0) - 2} ${top[layout.bracket.r] + BIG - 6} Q ${X(layout.bracket.c0) + 10} ${top[layout.bracket.r] + BIG / 2} ${X(layout.bracket.c0) - 2} ${top[layout.bracket.r] + 4} L ${X(layout.bracket.c1 + 1) - 2} ${top[layout.bracket.r] + 4}`}
          fill="none"
          stroke={C.ink}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      )}
      {shown.map((x, i) => {
        const cx = X(x.c) + CW / 2;
        const y0 = top[x.r];
        const o = input && x.kind === "op" ? 1 : op(x.step);
        if (x.small === "before")
          return (
            <text key={i} x={X(x.c) + 10} y={y0 + 32} textAnchor="middle" fontSize={26} fontWeight={800} fill={C.tenDark} opacity={o}>
              {x.t}
            </text>
          );
        if (x.small)
          return (
            <text key={i} x={cx} y={y0 + (x.small === "above" ? SMALL - 8 : 30)} textAnchor="middle" fontSize={28} fontWeight={800} fill={C.tenDark} opacity={o}>
              {x.t}
            </text>
          );
        const colour = x.kind === "placeholder" ? C.gold : x.kind === "answer" || x.kind === "rem" ? C.oneDark : C.ink;
        return (
          <g key={i} opacity={o}>
            <text x={before.has(`${x.r}:${x.c}`) ? cx + 8 : cx} y={y0 + BIG / 2 + 17} textAnchor="middle" fontSize={x.kind === "op" ? 44 : 50} fontWeight={800} fill={colour}>
              {x.t}
            </text>
            {x.cross && <line x1={cx - 18} y1={y0 + BIG - 18} x2={cx + 18} y2={y0 + 18} stroke={C.oneDark} strokeWidth={4} opacity={op(firstCrossStep(layout, x))} />}
          </g>
        );
      })}
      {boxes.map((b) => {
        const x = X(b.c) + 5;
        const y = top[b.r] + 6;
        return (
          <g
            key={`b${b.r}:${b.c}`}
            className={`wm-box${b.active ? " active" : ""}`}
            role="button"
            tabIndex={0}
            aria-label={b.label}
            aria-pressed={!!b.active}
            onClick={b.onTap}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                b.onTap?.();
              }
            }}
            style={{ cursor: b.onTap ? "pointer" : undefined }}
          >
            <rect x={x} y={y} width={CW - 10} height={BIG - 12} rx={10} fill={b.active ? "#fffbeb" : "#fff"} stroke={b.active ? C.gold : b.mark === false ? C.oneDark : C.line} strokeWidth={b.active ? 5 : 3} />
            <text x={x + (CW - 10) / 2} y={y + (BIG - 12) / 2 + 17} textAnchor="middle" fontSize={46} fontWeight={800} fill={C.ink}>
              {b.value}
            </text>
            {b.mark !== undefined && (
              <text x={x + CW - 16} y={y + 18} textAnchor="middle" fontSize={22} fontWeight={900} fill={b.mark ? "#15803d" : C.oneDark}>
                {b.mark ? "✓" : "✗"}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** A digit is crossed out when its exchange happens: the step of the first small mark above it. */
function firstCrossStep(layout: WrittenLayout, x: Cell): number {
  return layout.cells.find((y) => y.small === "above" && y.c === x.c)?.step ?? 0;
}
