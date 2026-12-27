// Fold it or cut it: move the line with a finger or the buttons, turn it, then fold along it or cut along it. A fold shows one
// half lying on the other. A cut pulls the parts away from each other.
import { Button } from "@ui-sdk/react/button";
import { type PointerEvent, useId, useRef, useState } from "react";
import { across, type Dot, equal, FURTHEST, type FoldWork, foundIn, half, type Line, matches, mirror, PAPERS, parts, sameLine, STEP } from "../../core/making/folding";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const d = (at: Dot[]) => `M${at.map((p) => p.map((v) => v.toFixed(2)).join(" ")).join(" L")}Z`;
const BIG: Dot[] = [[-60, -60], [160, -60], [160, 160], [-60, 160]];
const NAMED: Record<number, string> = { 2: "halves", 4: "quarters" };
const middle = (at: Dot[]): Dot => [at.reduce((n, p) => n + p[0], 0) / at.length, at.reduce((n, p) => n + p[1], 0) / at.length];

/** Where the line is drawn, from edge to edge. */
function Ruler({ line, found }: { line: Line; found?: boolean }) {
  const [nx, ny] = across(line);
  const [x, y] = [50 + nx * line.at * STEP, 50 + ny * line.at * STEP];
  const reach = line.turn % 2 ? 58 : 48;
  return <path className={found ? "fc-found" : "fc-line"} d={`M${x - ny * reach} ${y + nx * reach} L${x + ny * reach} ${y - nx * reach}`} />;
}

export const widget = defineWidget("fold-and-cut", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<FoldWork>(spec.start);
  const clip = useId().replace(/\W/g, "");
  const pulled = useRef<{ from: Dot; at: number }>(undefined);
  const { paper: name, by, still, colour } = spec;
  const { layers } = PAPERS[name];
  const { line, folds = [], cuts = [], on = [] } = work;
  const change = (next: Partial<FoldWork>) => {
    const now = { ...work, ...next };
    setWork(now);
    onWork?.(now);
  };
  const last = folds.at(-1);
  const folded = by === "fold" && !!last && sameLine(last, line);
  const fits = folded && matches(name, line);
  const pieces = parts(name, cuts);
  const fair = pieces.length > 1 && equal(pieces);
  const sizes = pieces.length;
  const cutHere = cuts.some((c) => sameLine(c, line));

  const move = (at: number) => {
    const next = Math.max(-FURTHEST, Math.min(FURTHEST, Math.round(at)));
    if (next !== line.at) change({ line: { ...line, at: next } });
  };
  const at = (e: PointerEvent<SVGSVGElement>): Dot => {
    const box = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100];
  };
  const pull = {
    onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
      if ((e.target as Element).closest("[role=button]")) return; // a part is being coloured
      e.currentTarget.setPointerCapture(e.pointerId);
      pulled.current = { from: at(e), at: line.at };
    },
    onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
      if (!pulled.current) return;
      const [x, y] = at(e);
      const [nx, ny] = across(line);
      move(pulled.current.at + ((x - pulled.current.from[0]) * nx + (y - pulled.current.from[1]) * ny) / STEP);
    },
    onPointerUp: () => (pulled.current = undefined),
    onPointerCancel: () => (pulled.current = undefined),
  };

  const note = () => {
    if (by === "fold") return !folded ? "Move the line, then fold." : fits ? "The halves match!" : "The halves don't match.";
    if (sizes < 2) return "Move the knife, then cut.";
    return fair ? `${sizes} equal parts${NAMED[sizes] ? `: ${NAMED[sizes]}!` : "!"}` : `${sizes} parts. They're not equal!`;
  };
  // a fold is shown as one half, and the other one turned over on top of it
  const flip = ([[ax, ay], [bx, by_], [cx, cy]] = [mirror(line, [0, 0]), mirror(line, [1, 0]), mirror(line, [0, 1])]) => `matrix(${bx - ax} ${by_ - ay} ${cx - ax} ${cy - ay} ${ax} ${ay})`;
  const drawing = layers.map((l, i) => <path key={i} d={d(l.at)} fill={l.fill} stroke="#1f2937" strokeWidth={i ? 1 : 2} strokeLinejoin="round" />);
  const arrows = line.turn === 2 ? ["▲", "▼"] : ["◀", "▶"];
  const label = by === "fold" ? "the fold line" : "the knife";
  return (
    <div className="widget-choice fc" data-by={by}>
      {spec.show && <VisualView visual={spec.show} />}
      <svg className="fc-table" viewBox="0 0 100 100" role="group" aria-label={`the ${name}: ${note()}`} {...pull}>
        {by === "fold" && !folded && drawing}
        {folded && (
          <>
            {([-1, 1] as const).map((side) => (
              <clipPath key={side} id={`${clip}${side}`}>
                <path d={d(half(BIG, line, side))} />
              </clipPath>
            ))}
            <path className="fc-was" d={d(layers[0].at)} />
            <g clipPath={`url(#${clip}-1)`}>{drawing}</g>
            <g key={folds.length} className="fc-flap" data-fits={fits || undefined}>
              <g transform={flip()}>
                <g clipPath={`url(#${clip}1)`}>{drawing}</g>
              </g>
            </g>
          </>
        )}
        {by === "cut" &&
          pieces.map((piece, i) => {
            const [x, y] = middle(piece);
            const apart = sizes > 1 ? 0.09 : 0;
            const id = `${clip}p${i}`;
            const tap = () => change({ on: on.includes(i) ? on.filter((o) => o !== i) : [...on, i] });
            const pressable = colour && sizes > 1;
            return (
              <g
                key={i}
                className="fc-part"
                style={{ transform: `translate(${(x - 50) * apart}px, ${(y - 50) * apart}px)` }}
                {...(pressable && {
                  role: "button",
                  tabIndex: 0,
                  "aria-label": `part ${i + 1}`,
                  "aria-pressed": on.includes(i),
                  onClick: tap,
                  onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tap()),
                })}
              >
                <clipPath id={id}>
                  <path d={d(piece)} />
                </clipPath>
                <g clipPath={`url(#${id})`}>{drawing}</g>
                <path className="fc-edge" d={d(piece)} data-on={on.includes(i) || undefined} />
              </g>
            );
          })}
        {by === "fold" && foundIn(spec, work).map((l) => <Ruler key={`${l.turn} ${l.at}`} line={l} found />)}
        {!cutHere && <Ruler line={line} />}
      </svg>
      <p className="fc-note" aria-live="polite" data-ok={fits || fair || undefined}>
        {note()}
      </p>
      <div className="fc-tools" role="group" aria-label={`move ${label}`}>
        <Button className="btn btn-soft" aria-label={line.turn === 2 ? "up" : "left"} disabled={line.at <= -FURTHEST} onClick={() => move(line.at - 1)}>
          {arrows[0]}
        </Button>
        <Button className="btn btn-soft" aria-label={line.turn === 2 ? "down" : "right"} disabled={line.at >= FURTHEST} onClick={() => move(line.at + 1)}>
          {arrows[1]}
        </Button>
        {!still && (
          <Button className="btn btn-soft" onClick={() => change({ line: { turn: (line.turn + 1) % 4, at: line.at } })}>
            ↻ Turn
          </Button>
        )}
        {by === "fold" ? (
          <Button className="btn fc-do" disabled={folded} onClick={() => change({ folds: [...folds, line].slice(-30) })}>
            Fold it
          </Button>
        ) : (
          <Button className="btn fc-do" disabled={cutHere || cuts.length > 2} onClick={() => change({ cuts: [...cuts, line], on: [] })}>
            Cut it
          </Button>
        )}
      </div>
      <div className="w-check">
        {by === "cut" && (
          <Button className="btn btn-soft" disabled={cuts.length === 0} onClick={() => change({ cuts: cuts.slice(0, -1), on: [] })}>
            Undo
          </Button>
        )}
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
