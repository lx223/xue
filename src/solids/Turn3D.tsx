// A solid the child can turn: drag it, use the arrow keys, or press the buttons. It is drawn as SVG, so every face, edge
// and vertex can be tapped, and it works in every browser. Nearer pieces are drawn over further ones.
import { type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { type Camera, camera, dot, facing, middle, type V3, type View } from "../core/solids/geometry";
import "./solids.css";

export interface Piece {
  key: string;
  corners: V3[];
  /** #rrggbb */
  colour: string;
  /** The line round it. Left out for the pieces of a curved face. */
  line?: string;
  /** Paper, not the outside of a solid: its back can be seen too, in this colour. */
  back?: string;
  /** Written flat on the face. */
  text?: string;
  /** What a tap on it does, and its name for a screen reader. */
  tap?: { name: string; pressed?: boolean; act(): void };
}

/** The camera, for points of the scene. */
export type Eye = Pick<Camera, "see" | "sees">;

interface Props {
  pieces: Piece[];
  /** Size of the scene: everything within this of the middle fits. */
  radius: number;
  /** The point to turn round. */
  about?: V3;
  from: View;
  /** The lowest and highest you can look from. */
  between?: [number, number];
  label: string;
  /** Drawn on top: edges, vertices and the places to tap them. */
  children?: (eye: Eye) => ReactNode;
  className?: string;
}

const DRAG_PX = 6; // less than this is a tap
const STEP = 45;
const SOFT: V3 = [-0.35, 0.8, 0.5];
const light = SOFT.map((x) => x / Math.hypot(...SOFT)) as V3;

export const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A number that glides to where it is set. */
export function useGlide(to: number, ms: number): number {
  const [now, setNow] = useState(to);
  const at = useRef(to);
  useEffect(() => {
    const from = at.current;
    if (from === to) return;
    const go = (x: number) => setNow((at.current = x));
    let frame = 0;
    const began = performance.now();
    const tick = (t: number) => {
      const k = still() ? 1 : Math.min(1, Math.max(0, (t - began) / ms));
      go(from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, ms]);
  return now;
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixed = (hex: string, into: string, much: number) => {
  const to = channels(into);
  return `rgb(${channels(hex).map((c, i) => Math.round(c + (to[i] - c) * much)).join(" ")})`;
};
/** Lighter or darker, by how much light falls on it. */
function lit(colour: string, corners: V3[], back: boolean): string {
  const f = dot(facing(corners), light) * (back ? -1 : 1); // 1 facing the light, -1 turned away
  return f > 0.24 ? mixed(colour, "#ffffff", (f - 0.24) * 0.45) : mixed(colour, "#1e2a5a", (0.24 - f) * 0.31);
}

export function Turn3D({ pieces, radius, about = [0, 0, 0], from, between = [-80, 80], label, children, className = "" }: Props) {
  const [view, setView] = useState(from);
  const [aim, setAim] = useState(from);
  const [held, setHeld] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; turned: boolean; at: View } | null>(null);
  const dragged = useRef(false);

  const clamp = useCallback((v: View): View => ({ round: v.round, up: Math.min(between[1], Math.max(between[0], v.up)) }), [between[0], between[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  // Buttons and keys glide; a finger moves it directly.
  useEffect(() => {
    if (aim.round === view.round && aim.up === view.up) return;
    const frame = requestAnimationFrame(() => {
      const near = (a: number, b: number) => (still() || Math.abs(b - a) < 0.6 ? b : a + (b - a) * 0.22);
      setView({ round: near(view.round, aim.round), up: near(view.up, aim.up) });
    });
    return () => cancelAnimationFrame(frame);
  }, [aim, view]);
  const turnBy = (round: number, up: number) => setAim((a) => clamp({ round: a.round + round, up: a.up + up }));

  const down = (e: PointerEvent) => {
    dragged.current = false;
    if (!drag.current) drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, turned: false, at: view };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    if (!d.turned) {
      if (Math.hypot(dx, dy) < DRAG_PX) return;
      d.turned = dragged.current = true;
      d.at = view;
      e.currentTarget.setPointerCapture(e.pointerId); // not before: a captured tap never reaches the face under it
      setHeld(true);
    }
    [d.x, d.y] = [e.clientX, e.clientY];
    d.at = clamp({ round: d.at.round - dx * 0.55, up: d.at.up + dy * 0.45 }); // not from `view`: a quick finger moves again before it is drawn
    setView(d.at);
    setAim(d.at);
  };
  const up = (e: PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setHeld(false);
    setTimeout(() => (dragged.current = false)); // after the click that ends a drag. Clicks from a screen reader come with no press before them.
  };
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 15], ArrowDown: [0, -15] }[e.key];
    if (!by) return;
    e.preventDefault();
    turnBy(by[0], by[1]);
  };

  const eye = camera(view, radius);
  const place = (p: V3): V3 => [p[0] - about[0], p[1] - about[1], p[2] - about[2]];
  const drawn = pieces
    .map((p) => {
      const corners = p.corners.map(place);
      return { ...p, corners, away: !eye.sees(corners), far: eye.away(middle(corners)) };
    })
    .filter((p) => p.back || !p.away)
    .sort((a, b) => b.far - a.far);

  return (
    <div className={`turn-3d ${className}`} data-held={held || undefined} data-moving={view.round !== aim.round || view.up !== aim.up ? "" : undefined}>
      <svg data-view={`${Math.round(view.round)} ${Math.round(view.up)}`} viewBox="-104 -104 208 208" role="group" aria-label={label} tabIndex={0} onKeyDown={keys} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={(e) => dragged.current && e.stopPropagation()}>
        {drawn.map((p) => {
          const at = p.corners.map(eye.see);
          const fill = lit(p.away ? p.back! : p.colour, p.corners, p.away);
          const { tap } = p;
          return (
            <g key={p.key} {...(tap && tapProps(tap.name, tap.act, tap.pressed))}>
              <polygon points={at.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ")} style={{ fill, stroke: p.line ?? fill }} strokeWidth={p.line ? 1.6 : 0.6} strokeLinejoin="round" />
              {p.text && <FaceText corners={p.corners} back={p.away} eye={eye} text={p.text} />}
            </g>
          );
        })}
        {children?.({ see: (p) => eye.see(place(p)), sees: (ps) => eye.sees(ps.map(place)) })}
      </svg>
      <div className="turn-buttons">
        <button type="button" aria-label="turn it left" onClick={() => turnBy(-STEP, 0)}>
          ↺
        </button>
        <button type="button" aria-label="turn it right" onClick={() => turnBy(STEP, 0)}>
          ↻
        </button>
        <button type="button" aria-label="look from higher up" onClick={() => turnBy(0, STEP)}>
          ↑
        </button>
        <button type="button" aria-label="look from lower down" onClick={() => turnBy(0, -STEP)}>
          ↓
        </button>
      </div>
    </div>
  );
}

/** For anything in the picture that can be tapped. */
export const tapProps = (name: string, act: () => void, pressed?: boolean) => ({
  className: "tap",
  role: "button",
  tabIndex: 0,
  "aria-label": name,
  "aria-pressed": pressed,
  onClick: act,
  onKeyDown: (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    act();
  },
});

/** A letter lying on the face, the right way round from whichever side you look. */
function FaceText({ corners, back, eye, text }: { corners: V3[]; back: boolean; eye: Camera; text: string }) {
  const c = middle(corners);
  const o = eye.see(c);
  // Across and down the face: net squares go top left, bottom left, bottom right, top right.
  const half = (a: V3, b: V3): V3 => a.map((x, i) => (x + b[i]) / 2) as V3;
  const right = eye.see(half(corners[2], corners[3]));
  const bottom = eye.see(half(corners[1], corners[2]));
  const flip = back ? -1 : 1;
  const m = [(right.x - o.x) * flip, (right.y - o.y) * flip, bottom.x - o.x, bottom.y - o.y].map((x) => (x / 50).toFixed(4));
  return (
    <text transform={`matrix(${m.join(" ")} ${o.x.toFixed(2)} ${o.y.toFixed(2)})`} textAnchor="middle" dominantBaseline="central" style={{ fontSize: 56, fontWeight: 900, fill: "#1e2a5a", pointerEvents: "none" } as CSSProperties}>
      {text}
    </text>
  );
}
