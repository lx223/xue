// Animate: a diagram whose parts appear and move while Pip talks. For things a still picture can't show:
// water climbing a stem, the Moon going round the Earth, a food chain building up, particles jiggling.
// Each element is an ordinary diagram element (visual-schema.ts) plus, all optional:
//   at      when it appears, as a share of the beat (0–1)
//   until   when it goes again
//   move    {x, y, from?, to?}: slide by x, y between two moments (default: from `at` to 0.85)
//   orbit   {x, y, turns?, tilt?}: circle a point (tilt < 1 flattens the path)
//   shake   how far it jiggles, in diagram units
import { transform } from "motion";
import type { DiagramElement } from "../../core/content/types";
import { DIAGRAM_ELEMENT } from "../../core/content/visual-schema";
import { check, s } from "../../core/schema";
import { ArrowDefs, DiagramEl } from "../../visuals/more";
import { defineScene, SCENE_H, SCENE_W, Stage, type SceneInput } from "../common";
import { FPS, useSpringAt, useTimeline } from "../timeline";

interface Motion {
  at?: number;
  until?: number;
  move?: { x: number; y: number; from?: number; to?: number };
  orbit?: { x: number; y: number; turns?: number; tilt?: number };
  shake?: number;
}
type Part = DiagramElement & Motion;
interface AnimateProps {
  w: number;
  h: number;
  elements: Part[];
  caption?: string;
  label?: string;
}

const share = s.opt(s.num({ min: 0, max: 1 }));
const MOTION = s.obj({
  at: share,
  until: share,
  move: s.opt(s.obj({ x: s.num(), y: s.num(), from: share, to: share })),
  orbit: s.opt(s.obj({ x: s.num(), y: s.num(), turns: s.opt(s.num()), tilt: s.opt(s.num({ min: 0, max: 1 })) })),
  shake: s.opt(s.num({ min: 0, max: 40 })),
});
const part = s.custom("a diagram element, with at, until, move, orbit or shake", (v, p) => {
  if (!v || typeof v !== "object") return [`${p}: expected an element`];
  const { at, until, move, orbit, shake, ...el } = v as Part;
  const out = [...check(DIAGRAM_ELEMENT, el, p), ...check(MOTION, { at, until, move, orbit, shake }, p)];
  if (orbit && !("x" in el && "y" in el)) out.push(`${p}.orbit: only an element with x and y can go round something`);
  return out;
});

/** How far element `e` has moved, `p` of the way through the beat (0–1) and `t` seconds in. */
export function offsetAt(e: Part, p: number, t: number, i = 0): { x: number; y: number } {
  let [x, y] = [0, 0];
  if (e.move) {
    const from = e.move.from ?? e.at ?? 0;
    const k = transform(p, [from, Math.max(from + 0.01, e.move.to ?? 0.85)], [0, 1]);
    const eased = k * k * (3 - 2 * k);
    x += e.move.x * eased;
    y += e.move.y * eased;
  }
  if (e.orbit && "x" in e) {
    const tilt = e.orbit.tilt ?? 1;
    const [dx, dy] = [e.x - e.orbit.x, (e.y - e.orbit.y) / (tilt || 1)];
    const turn = -2 * Math.PI * (e.orbit.turns ?? 1) * p; // anticlockwise on screen, as seen from above the North Pole
    x += e.orbit.x + dx * Math.cos(turn) - dy * Math.sin(turn) - e.x;
    y += e.orbit.y + (dx * Math.sin(turn) + dy * Math.cos(turn)) * tilt - e.y;
  }
  if (e.shake) {
    x += e.shake * Math.sin(t * 19 + i * 2.1);
    y += e.shake * Math.cos(t * 23 + i * 1.3);
  }
  return { x, y };
}

const Animate: React.FC<SceneInput<AnimateProps>> = ({ props }) => {
  const { frame, frames } = useTimeline();
  const cap = useSpringAt(20, 20);
  const p = Math.min(1, frame / Math.max(1, frames));
  const box = { x: 60, y: 24, w: SCENE_W - 120, h: SCENE_H - (props.caption ? 130 : 48) };
  return (
    <Stage caption={props.caption} captionOpacity={cap}>
      <svg {...{ x: box.x, y: box.y, width: box.w, height: box.h }} viewBox={`0 0 ${props.w} ${props.h}`} role="img" aria-label={props.label ?? props.caption ?? "diagram"}>
        <ArrowDefs />
        {props.elements.map((e, i) => {
          const seen = e.at ? transform(p, [e.at, e.at + 0.06], [0, 1]) : 1;
          const gone = e.until !== undefined ? transform(p, [e.until, Math.min(1, e.until + 0.06)], [1, 0]) : 1;
          const opacity = Math.min(seen, gone);
          const o = offsetAt(e, p, frame / FPS, i);
          return opacity > 0 ? (
            <g key={i} opacity={opacity} transform={`translate(${o.x} ${o.y})`}>
              <DiagramEl e={e} />
            </g>
          ) : null;
        })}
      </svg>
    </Stage>
  );
};

export const scenes = [
  defineScene<AnimateProps>({
    name: "Animate",
    description: "A diagram whose parts appear and move: {w, h, elements: [diagram element + at, until, move, orbit, shake], caption?}",
    params: s.obj({ w: s.num({ min: 10, max: 2000 }), h: s.num({ min: 10, max: 2000 }), elements: s.arr(part, 1, 120), caption: s.opt(s.text()), label: s.opt(s.text()) }),
    component: Animate,
  }),
];
