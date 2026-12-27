// A picture of the space lab drawn flat, for a browser that can't draw 3D, and while the 3D downloads. Same things, same places, plainer.
import { Fragment, type ReactElement } from "react";
import { axes, type Eye, type Frame, mix, project, type Skin, sub, type Thing, unit, type V, dot } from "./view";

const HIGH = 200;
const COLOUR: Record<Skin, string> = {
  earth: "#2f8fd8", moon: "#e4dfd2", sun: "#ffc42e", mercury: "#b3a99c", venus: "#efd49b", mars: "#cf6d45", jupiter: "#dcb58d", saturn: "#e6cf98", uranus: "#a5e3e7", neptune: "#3f6ae0", cloud: "#ffffff", leaves: "#3f9d48", sea: "#1f86d6", lamp: "#ffffff",
  clay: "#c98b5a",
};

export function FlatSpace({ frame: { sky, light, things, names = [] }, eye, aspect, label }: { frame: Frame; eye: Eye; aspect: number; label?: string }) {
  const wide = HIGH * aspect;
  const [right, up, ahead] = axes(eye);
  /** The part of a shape that is in front of the eye. */
  const inFront = (pts: V[]): V[] =>
    pts.flatMap((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const [a, b] = [p, q].map((v) => dot(sub(v, eye.at), ahead) - 0.1);
      return [...(a > 0 ? [p] : []), ...(a > 0 !== b > 0 ? [mix(p, q, a / (a - b))] : [])];
    });
  const spot = (p: V) => {
    const s = project(eye, aspect, p);
    return s && { x: ((s.x + 1) / 2) * wide, y: ((1 - s.y) / 2) * HIGH, deep: s.deep, k: (s.scale * HIGH) / 2 };
  };
  const path = (pts: V[]) => {
    const at = inFront(pts).map(spot);
    return at.length > 2 && at.every((p) => p) ? `M${at.map((p) => `${p!.x.toFixed(1)} ${p!.y.toFixed(1)}`).join("L")}` : "";
  };
  const draw = (x: Thing): [deep: number, picture: ReactElement] | undefined => {
    if (x.k === "stars") return x.o > 0.05 ? [1e6, <g fill="#fff" opacity={x.o}>{Array.from({ length: 70 }, (_, i) => <circle key={i} cx={((i * 0.618) % 1) * wide} cy={((i * 0.377 + 0.13) % 1) * HIGH} r={0.4 + (i % 3) * 0.3} />)}</g>] : undefined;
    if (x.k === "face") {
      const d = path(x.pts);
      const deep = x.pts.reduce((sum, p) => sum + (spot(p)?.deep ?? 0), 0) / x.pts.length;
      return d ? [x.pts.length > 30 && x.pts[0][1] === x.pts[9][1] ? 1e4 - x.pts[0][1] : deep, <path d={`${d}Z`} fill={x.colour} opacity={x.o} />] : undefined;
    }
    if (x.k === "ring") {
      const round = Array.from({ length: 49 }, (_, i): V => [x.at[0] + Math.cos((i / 24) * Math.PI) * x.r, x.at[1], x.at[2] + Math.sin((i / 24) * Math.PI) * x.r]);
      return [5e3, <path d={path(round)} fill="none" stroke={x.colour} strokeWidth="1.2" opacity={x.o} />];
    }
    if (x.k === "line" || x.k === "cone") {
      const [a, b] = [spot(x.from), spot(x.to)];
      if (!a || !b) return undefined;
      const deep = (a.deep + b.deep) / 2;
      if (x.k === "line") return [deep, <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={x.colour} strokeWidth={Math.max(0.8, x.wide * 2 * a.k)} strokeLinecap="round" opacity={x.o} />];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const long = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [-dy / long, dx / long];
      const [r0, r1] = [x.r0 * a.k, x.r1 * b.k];
      return [4e3, <path d={`M${a.x + nx * r0} ${a.y + ny * r0}L${b.x + nx * r1} ${b.y + ny * r1}L${b.x - nx * r1} ${b.y - ny * r1}L${a.x - nx * r0} ${a.y - ny * r0}Z`} fill={x.colour} opacity={x.o} />];
    }
    const p = spot(x.at);
    if (!p) return undefined;
    if (x.k === "glow") return [p.deep + 0.01, <circle cx={p.x} cy={p.y} r={(x.size * p.k) / 3} fill={x.colour} opacity={0.3 * (x.o ?? 1)} />];
    if (x.k === "dot") return [p.deep, <circle cx={p.x} cy={p.y} r={x.size / 4} fill={x.colour} opacity={x.o} />];
    if (x.k === "rings") return [p.deep - 0.01, <ellipse cx={p.x} cy={p.y} rx={x.r * 1.9 * p.k} ry={x.r * 0.6 * p.k} fill="none" stroke="#e8d9ae" strokeWidth={x.r * 0.5 * p.k} opacity="0.85" />];
    if (x.k === "pip") {
      const head = spot([x.at[0] + x.up[0] * x.size, x.at[1] + x.up[1] * x.size, x.at[2] + x.up[2] * x.size]) ?? p;
      const r = Math.max(3, x.size * p.k * 0.3);
      return [p.deep - x.size, <g>
        <ellipse cx={(p.x + head.x) / 2} cy={(p.y + head.y) / 2} rx={r} ry={r * 1.3} fill="#ff8a3d" stroke="#fff" strokeWidth="1" />
        <circle cx={head.x * 0.7 + p.x * 0.3} cy={head.y * 0.7 + p.y * 0.3} r={r * 0.75} fill="#ffd9b8" />
      </g>];
    }
    const r = x.r * p.k;
    // How the light falls: `side` across the picture, `front` towards the eye.
    const ray = x.lit && light ? unit(sub(light.at, x.at)) : undefined;
    const [lx, ly, front] = ray ? [dot(ray, right), -dot(ray, up), -dot(ray, ahead)] : [0, 0, 1];
    return [x.skin === "sea" ? 3e3 : p.deep, <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
      <circle r={r} fill={x.tint ?? COLOUR[x.skin]} />
      {ray && r > 2 && x.skin !== "sea" && x.skin !== "leaves" && <path transform={`rotate(${(Math.atan2(ly, lx) * 180) / Math.PI})`} d={`M0 ${-r}A${r} ${r} 0 0 0 0 ${r}A${Math.abs(front) * r} ${r} 0 0 ${front > 0 ? 1 : 0} 0 ${-r}Z`} fill="#0b1030" opacity="0.72" />}
    </g>];
  };
  const drawn = things.flatMap((x) => {
    const d = draw(x);
    return d ? [d] : [];
  });
  return (
    <svg viewBox={`0 0 ${wide.toFixed(1)} ${HIGH}`} style={{ background: sky }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} preserveAspectRatio="xMidYMid slice">
      {drawn.sort((a, b) => b[0] - a[0]).map(([, picture], i) => <Fragment key={i}>{picture}</Fragment>)}
      {names.map(({ text, at, quiet }, i) => {
        const p = spot(at);
        return p && <text key={i} x={p.x} y={p.y} fill="#fff" stroke="#120d33" strokeWidth="2" paintOrder="stroke" fontSize={quiet ? 10 : 13} fontWeight="800" textAnchor="middle" dominantBaseline="middle">{text}</text>;
      })}
    </svg>
  );
}
