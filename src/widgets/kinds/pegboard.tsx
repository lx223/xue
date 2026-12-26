// A pegboard with an elastic band on it: pull a corner to another peg, and watch what the board says about the shape.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { angleOf, COLS, describe, holds, type Peg, type PegWork, ROWS, shapeFacts, spot } from "../../core/making/pegboard";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const STEP = 10;
const EDGE = 7;
const ARROWS: Record<string, Peg> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const ALL: Peg[] = Array.from({ length: COLS * ROWS }, (_, i) => [i % COLS, Math.floor(i / COLS)]);
type P = [number, number];
const toward = (a: P, b: P, by: number): P => {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [a[0] + ((b[0] - a[0]) / far) * by, a[1] + ((b[1] - a[1]) / far) * by];
};

export const widget = defineWidget("pegboard", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<PegWork>(spec.start);
  const [before, setBefore] = useState<PegWork[]>([]); // for Undo
  const [held, setHeld] = useState<number>();
  const board = useRef<SVGSVGElement>(null);
  const from = useRef<PegWork>(undefined);
  const { at } = work;
  const place = (peg: Peg): P => spot(peg, spec.pegs).map((v) => EDGE + v * STEP) as P;
  const [width, height] = [EDGE * 2 + (COLS - 1 + (spec.pegs === "triangles" ? 0.5 : 0)) * STEP, EDGE * 2 + (ROWS - 1) * STEP * (spec.pegs === "triangles" ? Math.sqrt(3) / 2 : 1)];
  const pts = at.map(place);
  const good = holds(work, spec);
  const moved = (i: number, peg: Peg): PegWork => (at.some((p, j) => j !== i && String(p) === String(peg)) ? work : { at: at.map((p, j) => (j === i ? peg : p)) });
  const settle = (next: PegWork, was: PegWork) => {
    setWork(next);
    if (JSON.stringify(next) === JSON.stringify(was)) return;
    setBefore([...before, was]);
    onWork?.(next);
  };
  const nearest = (e: React.PointerEvent): Peg => {
    const box = board.current!.getBoundingClientRect();
    const [x, y] = [((e.clientX - box.left) / box.width) * width, ((e.clientY - box.top) / box.height) * height];
    const far = (p: Peg) => Math.hypot(place(p)[0] - x, place(p)[1] - y);
    return ALL.reduce((a, b) => (far(b) < far(a) ? b : a));
  };
  const lines = spec.figure === "lines" ? [[0, 1], [2, 3]] : spec.figure === "angle" ? [[0, 1], [1, 2]] : at.map((_, i) => [i, (i + 1) % at.length]);

  return (
    <div className="widget-choice pg">
      {spec.show && <VisualView visual={spec.show} />}
      <svg ref={board} className="pg-board" viewBox={`0 0 ${width} ${height}`} role="group" aria-label="the pegboard">
        {ALL.map((p) => {
          const [x, y] = place(p);
          return <circle key={String(p)} className="pg-peg" cx={x} cy={y} r={0.9} />;
        })}
        {spec.figure === "shape" && <polygon className="pg-shape" data-bad={!good || undefined} points={pts.map(String).join(" ")} />}
        {spec.figure === "lines" && lines.map(([a, b]) => <line key={a} className="pg-far" {...ends(toward(pts[a], pts[b], -200), toward(pts[b], pts[a], -200))} />)}
        {good && spec.figure === "angle" && <Sweep corner={pts[1]} arm={pts[0]} {...angleOf(at, spec.pegs)} />}
        {good && spec.figure === "shape" && <Marks at={at} pts={pts} spec={spec} />}
        {lines.map(([a, b]) => <line key={a} className="pg-band" {...ends(pts[a], pts[b])} />)}
        {pts.map(([x, y], i) => {
          const name = "ABCDEF"[i];
          if (spec.fixed?.includes(i)) return <circle key={i} className="pg-fixed" cx={x} cy={y} r={1.8} />;
          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              className="pg-corner"
              data-held={held === i || undefined}
              aria-label={`corner ${name}, column ${at[i][0] + 1}, row ${at[i][1] + 1}`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                from.current = work;
                setHeld(i);
              }}
              onPointerMove={(e) => held === i && setWork(moved(i, nearest(e)))}
              onPointerUp={(e) => {
                if (held !== i) return;
                setHeld(undefined);
                settle(moved(i, nearest(e)), from.current!);
              }}
              onPointerCancel={() => (setHeld(undefined), setWork(from.current!))}
              onKeyDown={(e) => {
                const by = ARROWS[e.key];
                if (!by) return;
                e.preventDefault();
                const to: Peg = [at[i][0] + by[0], at[i][1] + by[1]];
                if (ALL.some((p) => String(p) === String(to))) settle(moved(i, to), work);
              }}
            >
              <circle className="pg-reach" cx={x} cy={y} r={5.4} />
              <circle cx={x} cy={y} r={2.9} />
              <text x={x} y={y + 1.2}>{name}</text>
            </g>
          );
        })}
      </svg>
      {spec.says && (
        <p className="pg-says" aria-live="polite">
          {describe(work, spec).map((t) => <span key={t}>{t}</span>)}
        </p>
      )}
      <div className="w-check">
        <Button
          className="btn btn-soft"
          disabled={!before.length}
          onClick={() => {
            const last = before.at(-1)!;
            setBefore(before.slice(0, -1));
            setWork(last);
            onWork?.(last);
          }}
        >
          Undo
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

const ends = ([x1, y1]: P, [x2, y2]: P) => ({ x1, y1, x2, y2 });

/** The angle that is measured: a square corner, or an arc from the first arm, clockwise. */
function Sweep({ corner: [x, y], arm, kind, degrees }: { corner: P; arm: P; kind: string; degrees: number }) {
  const start = Math.atan2(arm[1] - y, arm[0] - x);
  const on = (turn: number, r: number) => `${x + r * Math.cos(start + turn)} ${y + r * Math.sin(start + turn)}`;
  if (kind === "right") return <path className="pg-angle" d={`M${on(0, 5)} L${on(Math.PI / 4, 5 * Math.SQRT2)} L${on(Math.PI / 2, 5)} L${x} ${y}Z`} />;
  const turn = (degrees * Math.PI) / 180;
  return <path className="pg-angle" d={`M${x} ${y} L${on(0, 7)} A7 7 0 ${degrees > 180 ? 1 : 0} 1 ${on(turn, 7)}Z`} />;
}

/** Square corners, ticks on equal sides, arrows on parallel sides and fold lines: whatever the board talks about. */
function Marks({ at, pts, spec }: { at: Peg[]; pts: P[]; spec: { pegs?: "squares" | "triangles"; says?: string[] } }) {
  const says = (x: string) => spec.says?.includes(x);
  const f = shapeFacts(at, spec.pegs);
  const n = pts.length;
  const mid = (i: number): P => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
  const lean = (i: number) => (Math.atan2(pts[(i + 1) % n][1] - pts[i][1], pts[(i + 1) % n][0] - pts[i][0]) * 180) / Math.PI;
  const ways: number[] = []; // the first side of each direction that has a parallel
  for (const [a] of f.parallel) if (!f.parallel.some(([x, y]) => y === a && x < a) && !ways.includes(a)) ways.push(a);
  return (
    <>
      {(says("corners") || says("angles") || says("name") || says("regular")) &&
        f.corners.map((kind, i) => {
          if (kind !== "right") return null;
          const [a, b] = [toward(pts[i], pts[(i + n - 1) % n], 4.6), toward(pts[i], pts[(i + 1) % n], 4.6)];
          return <path key={i} className="pg-angle" d={`M${a} L${a[0] + b[0] - pts[i][0]} ${a[1] + b[1] - pts[i][1]} L${b} L${pts[i]}Z`} />;
        })}
      {(says("sides") || says("regular")) &&
        f.equalSides.map((group, i) => group >= 0 && (
          <g key={i} className="pg-tick" transform={`translate(${mid(i)}) rotate(${lean(i)})`}>
            {Array.from({ length: group + 1 }, (_, t) => <line key={t} x1={(t - group / 2) * 1.5} x2={(t - group / 2) * 1.5} y1={-2} y2={2} />)}
          </g>
        ))}
      {says("parallel") &&
        ways.flatMap((a, group) => [a, ...f.parallel.filter(([x]) => x === a).map(([, y]) => y)].map((i) => {
          const tilt = ((lean(i) % 180) + 180) % 180;
          return (
            <g key={`${group}-${i}`} className="pg-arrow" transform={`translate(${mid(i)}) rotate(${tilt})`}>
              {Array.from({ length: group + 1 }, (_, t) => <path key={t} d={`M${(t - group / 2) * 2 - 1.2} -2 l2.4 2 l-2.4 2`} />)}
            </g>
          );
        }))}
      {says("symmetry") &&
        f.symmetry.map(([a, b], i) => {
          const [p, q] = [a, b].map(([x, y]) => [EDGE + x * STEP, EDGE + y * STEP] as P);
          return <line key={i} className="pg-fold" {...ends(toward(p, q, -80), toward(q, p, -80))} />;
        })}
    </>
  );
}
