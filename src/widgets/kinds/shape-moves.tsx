// Slide, turn and flip a shape on a grid, to land it on a target or to do what Pip asks.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { type Dot, inside, kindOf, type Move, moved, MOVES, type MoveWork, placeOf, SLIDES, tell } from "../../core/making/moving";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const U = 10; // one square
const LOOK: Record<Move, [sign: string, plain: string, formal: string]> = {
  left: ["←", "slide left", "translate left"],
  right: ["→", "slide right", "translate right"],
  up: ["↑", "slide up", "translate up"],
  down: ["↓", "slide down", "translate down"],
  clockwise: ["↻", "turn clockwise", "rotate clockwise"],
  anticlockwise: ["↺", "turn anticlockwise", "rotate anticlockwise"],
  across: ["⇆", "flip left to right", "reflect left to right"],
  over: ["⇅", "flip top to bottom", "reflect top to bottom"],
};
const HEADS = { slide: ["Slide", "Translate"], turn: ["Turn", "Rotate"], flip: ["Flip", "Reflect"] } as const;

export const widget = defineWidget("shape-moves", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<MoveWork>(spec.start);
  const [last, setLast] = useState<Move>(); // the move to show happening
  const [pulled, setPulled] = useState<Dot>(); // while a finger slides it
  const board = useRef<SVGSVGElement>(null);
  const grab = useRef<Dot>(undefined);
  const { grid, formal } = spec;
  const [x0, x1, y0, y1] = [...grid.x, ...grid.y];
  const edge = spec.around ? 15 : grid.axes ? 6 : 3;
  const [W, H] = [(x1 - x0) * U + 2 * edge, (y1 - y0) * U + 2 * edge];
  const X = (x: number) => edge + (x - x0) * U;
  const Y = (y: number) => edge + (y1 - y) * U;
  const at = placeOf(work, spec);
  const goal = spec.target ? spec.goals.find((g) => g.at)?.at : undefined;
  const slides = spec.can.includes("slide");
  const flips = spec.can.includes("flip") ? spec.mirror : undefined;
  const many = x1 - x0 > 10; // room for every other number only

  const put = (moves: Move[], show?: Move) => {
    setLast(show);
    setWork({ moves });
    onWork?.({ moves });
  };
  const fits = (m: Move) => work.moves.length < 60 && inside(moved(at, m, spec), spec);
  const squares = (e: React.PointerEvent): Dot => {
    const b = board.current!.getBoundingClientRect();
    const one = (b.width / W) * U;
    return [e.clientX / one, -e.clientY / one];
  };
  const slidTo = (e: React.PointerEvent): Dot => {
    const now = squares(e);
    const by = (i: 0 | 1, [lo, hi]: [number, number]) => {
      const vs = at.map((p) => p[i]);
      return Math.min(hi - Math.max(...vs), Math.max(lo - Math.min(...vs), Math.round(now[i] - grab.current![i])));
    };
    return [by(0, grid.x), by(1, grid.y)];
  };
  const tools = MOVES.filter((m) => spec.can.includes(kindOf(m)) && !(m === "across" && spec.mirror && spec.mirror.x === undefined) && !(m === "over" && spec.mirror && spec.mirror.y === undefined));
  const [cx, cy] = turnPoint(at, spec.pin);
  const from = !last
    ? undefined
    : last in SLIDES
      ? `translate(${-SLIDES[last as "left"][0] * U}px, ${SLIDES[last as "left"][1] * U}px)`
      : { clockwise: "rotate(-90deg)", anticlockwise: "rotate(90deg)", across: "scaleX(-1)", over: "scaleY(-1)" }[last as "across"];
  const origin = last === "across" && spec.mirror ? [spec.mirror.x!, cy] : last === "over" && spec.mirror ? [cx, spec.mirror.y!] : [cx, cy];
  const poly = (p: Dot[]) => p.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ");
  const said = tell(work, formal);

  return (
    <div className="widget-choice st">
      {spec.show && <VisualView visual={spec.show} />}
      <svg ref={board} className="st-board" data-many={many || undefined} data-around={spec.around ? "" : undefined} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`the grid. The shape is at ${at.map(([x, y]) => `(${x}, ${y})`).join(" ")}`}>
        <g className="st-grid">
          {range(x0, x1).map((x) => <line key={`x${x}`} data-axis={(grid.axes && x === 0) || undefined} x1={X(x)} x2={X(x)} y1={Y(y0)} y2={Y(y1)} />)}
          {range(y0, y1).map((y) => <line key={`y${y}`} data-axis={(grid.axes && y === 0) || undefined} x1={X(x0)} x2={X(x1)} y1={Y(y)} y2={Y(y)} />)}
          {grid.axes && range(x0, x1).map((x) => !(many && x % 2) && <text key={`tx${x}`} x={X(x) - (x ? 0 : 2.6)} y={Y(0) + 4.6}>{x < 0 ? `−${-x}` : x}</text>)}
          {grid.axes && range(y0, y1).map((y) => y !== 0 && !(many && y % 2) && <text key={`ty${y}`} x={X(0) - 2.8} y={Y(y) + 1.4}>{y < 0 ? `−${-y}` : y}</text>)}
        </g>
        {spec.around?.map((icon, i) => {
          const [mx, my] = [W / 2 - 7, H / 2 - 7];
          const [x, y] = [[mx, 0], [W - 14, my], [mx, H - 14], [0, my]][i];
          return <image key={icon} href={iconUrl(icon)} x={x} y={y} width={14} height={14} />;
        })}
        {flips?.x !== undefined && <line className="st-mirror" x1={X(flips.x)} x2={X(flips.x)} y1={Y(y0) + 3} y2={Y(y1) - 3} />}
        {flips?.y !== undefined && <line className="st-mirror" x1={X(x0) - 3} x2={X(x1) + 3} y1={Y(flips.y)} y2={Y(flips.y)} />}
        {spec.beside?.map((b, i) => <Shape key={i} at={b} className="st-beside" poly={poly} />)}
        {work.moves.length > 0 && <Shape at={spec.shape} className="st-was" poly={poly} />}
        {goal && <Shape at={goal} className="st-goal" picture={spec.picture} poly={poly} X={X} Y={Y} />}
        <g transform={pulled ? `translate(${pulled[0] * U} ${-pulled[1] * U})` : undefined}>
          <g
            key={work.moves.length}
            className="st-shape"
            data-slides={slides || undefined}
            style={from ? ({ "--from": from, transformOrigin: `${X(origin[0])}px ${Y(origin[1])}px` } as React.CSSProperties) : { animation: "none" }}
            onPointerDown={(e) => {
              if (!slides) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              grab.current = squares(e);
              setPulled([0, 0]);
            }}
            onPointerMove={(e) => pulled && setPulled(slidTo(e))}
            onPointerUp={(e) => {
              if (!pulled) return;
              const [dx, dy] = slidTo(e);
              setPulled(undefined);
              const more: Move[] = [...Array.from({ length: Math.abs(dx) }, (): Move => (dx > 0 ? "right" : "left")), ...Array.from({ length: Math.abs(dy) }, (): Move => (dy > 0 ? "up" : "down"))];
              if (more.length && work.moves.length + more.length <= 60) put([...work.moves, ...more]);
            }}
            onPointerCancel={() => setPulled(undefined)}
          >
            <Shape at={at} picture={spec.picture} poly={poly} X={X} Y={Y} />
            {spec.track !== undefined && <circle className="st-corner" cx={X(at[spec.track][0])} cy={Y(at[spec.track][1])} r={2.2} />}
          </g>
        </g>
        {spec.pin && spec.can.includes("turn") && <circle className="st-pin" cx={X(spec.pin[0])} cy={Y(spec.pin[1])} r={1.7} />}
      </svg>
      <p className="st-said" aria-live="polite">
        {spec.track !== undefined && grid.axes && <b>{`● (${at[spec.track].map((v) => (v < 0 ? `−${-v}` : v)).join(", ")})`}</b>}
        {said.length ? said.slice(-3).map((t, i) => <span key={i}>{t}</span>) : <i>Nothing moved yet</i>}
      </p>
      <div className="st-tools">
        {(["slide", "turn", "flip"] as const).filter((k) => tools.some((m) => kindOf(m) === k)).map((k) => (
          <div key={k} role="group" aria-label={HEADS[k][formal ? 1 : 0]}>
            <span>{HEADS[k][formal ? 1 : 0]}</span>
            {tools.filter((m) => kindOf(m) === k).map((m) => (
              <Button key={m} className="btn btn-soft" aria-label={LOOK[m][formal ? 2 : 1]} disabled={!fits(m)} onClick={() => put([...work.moves, m], m)}>
                {LOOK[m][0]}
              </Button>
            ))}
          </div>
        ))}
      </div>
      <div className="w-check">
        <Button className="btn btn-soft" disabled={work.moves.length <= spec.start.moves.length} onClick={() => put(work.moves.slice(0, -1))}>
          Undo
        </Button>
        <Button className="btn btn-soft" disabled={work.moves.length <= spec.start.moves.length} onClick={() => put(spec.start.moves)}>
          Start again
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
function turnPoint(at: Dot[], pin?: Dot): Dot {
  if (pin) return pin;
  const mid = (i: 0 | 1) => (Math.min(...at.map((p) => p[i])) + Math.max(...at.map((p) => p[i]))) / 2;
  return [mid(0), mid(1)];
}

/** The shape, or the picture in its box, which may be turned or in mirror image. */
function Shape({ at, picture, poly, className, X, Y }: { at: Dot[]; picture?: Parameters<typeof iconUrl>[0]; poly: (p: Dot[]) => string; className?: string; X?: (x: number) => number; Y?: (y: number) => number }) {
  if (!picture || !X || !Y) return <polygon className={className} points={poly(at)} />;
  const [o, right, , down] = at.map(([x, y]) => [X(x), Y(y)]);
  return (
    <g className={className}>
      <polygon className="st-box" points={poly(at)} />
      <image href={iconUrl(picture)} width={1} height={1} transform={`matrix(${right[0] - o[0]} ${right[1] - o[1]} ${down[0] - o[0]} ${down[1] - o[1]} ${o[0]} ${o[1]})`} />
    </g>
  );
}
