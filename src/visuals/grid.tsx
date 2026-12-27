// Coordinate grid (four quadrants or first quadrant), square grid or dot grid. Draws given points, lines and
// polygons; with `onPick` it becomes the input surface for plot-point, graph-draw and shape-draw.
import { useId, useRef } from "react";
import type { GridSpec } from "../core/content/types";
import { svgPoint } from "./layout";
import { C } from "./palette";
import { compileFn, samplePieces, strips } from "./plot";

const TONES = { a: [C.ten, "#3b82f633"], b: [C.one, "#fb923c33"], c: [C.hundred, "#22c55e33"] } as const;

export interface GridGeo {
  W: number;
  H: number;
  X: (x: number) => number;
  Y: (y: number) => number;
  invert: (px: number, py: number) => { x: number; y: number };
}

export function gridGeo(g: GridSpec, size = 560): GridGeo {
  const [x0, x1] = [Math.min(...g.x), Math.max(...g.x)];
  const [y0, y1] = [Math.min(...g.y), Math.max(...g.y)];
  const pad = g.axes === false ? 24 : 48;
  const unit = (size - 2 * pad) / Math.max(x1 - x0, y1 - y0, 1);
  // fit: x and y scaled separately to a 4:3 plot (trig graphs, x from 0 to 360); default: equal units (squares)
  const ux = g.fit ? (size - 2 * pad) / Math.max(x1 - x0, 1e-9) : unit;
  const uy = g.fit ? (size * 0.72 - 2 * pad) / Math.max(y1 - y0, 1e-9) : unit;
  const W = (x1 - x0) * ux + 2 * pad;
  const H = (y1 - y0) * uy + 2 * pad;
  return {
    W,
    H,
    X: (x) => pad + (x - x0) * ux,
    Y: (y) => H - pad - (y - y0) * uy,
    invert: (px, py) => ({ x: x0 + (px - pad) / ux, y: y0 + (H - pad - py) / uy }),
  };
}

export const snapTo = (v: number, snap: number) => Math.round(Math.round(v / snap) * snap * 1e6) / 1e6;
export const clampTo = (v: number, range: [number, number]) => Math.min(Math.max(...range), Math.max(Math.min(...range), v));

/** Where an infinite line through a and b crosses the grid box (for `extend`). */
function extendLine(g: GridSpec, a: { x: number; y: number }, b: { x: number; y: number }) {
  const [x0, x1] = [Math.min(...g.x), Math.max(...g.x)];
  const [y0, y1] = [Math.min(...g.y), Math.max(...g.y)];
  if (a.x === b.x) return [{ x: a.x, y: y0 }, { x: a.x, y: y1 }];
  const m = (b.y - a.y) / (b.x - a.x);
  const at = (x: number) => ({ x, y: a.y + m * (x - a.x) });
  const pts = [at(x0), at(x1)];
  if (m !== 0) pts.push({ x: a.x + (y0 - a.y) / m, y: y0 }, { x: a.x + (y1 - a.y) / m, y: y1 });
  const inside = pts.filter((p) => p.x >= x0 - 1e-9 && p.x <= x1 + 1e-9 && p.y >= y0 - 1e-9 && p.y <= y1 + 1e-9);
  inside.sort((p, q) => p.x - q.x || p.y - q.y);
  return [inside[0] ?? a, inside[inside.length - 1] ?? b];
}

export function GridSVG({
  grid: g,
  onPick,
  onAim,
  cursor,
  children,
  label,
}: {
  grid: GridSpec;
  /** Pointer position in grid units (unsnapped) when the child lifts their finger. */
  onPick?: (p: { x: number; y: number }) => void;
  /** Position while the finger is down (undefined when it lifts), so a child can slide to the right spot first. */
  onAim?: (p: { x: number; y: number } | undefined) => void;
  cursor?: { x: number; y: number };
  children?: (geo: GridGeo) => React.ReactNode;
  label?: string;
}) {
  const geo = gridGeo(g);
  const { W, H, X, Y } = geo;
  const step = g.step ?? 1;
  const [x0, x1] = [Math.min(...g.x), Math.max(...g.x)];
  const [y0, y1] = [Math.min(...g.y), Math.max(...g.y)];
  const n = Math.max(x1 - x0, y1 - y0) / step;
  const labelEvery = g.labelEvery ?? (n > 20 ? step * Math.ceil(n / 10) : step);
  const yStep = g.yStep ?? step;
  const yLabelEvery = g.yLabelEvery ?? (g.yStep !== undefined ? yStep : labelEvery);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9 && xs.length < 200; v += step) xs.push(Math.round(v * 1e6) / 1e6);
  for (let v = Math.ceil(y0 / yStep) * yStep; v <= y1 + 1e-9 && ys.length < 200; v += yStep) ys.push(Math.round(v * 1e6) / 1e6);
  const axes = g.axes !== false;
  const clipId = useId().replace(/:/g, "");
  const clampY = (y: number) => (Number.isFinite(y) ? Math.min(y1 + (y1 - y0), Math.max(y0 - (y1 - y0), y)) : 0);
  const ax = x0 <= 0 && x1 >= 0 ? 0 : x0;
  const ay = y0 <= 0 && y1 >= 0 ? 0 : y0;
  const isLabel = (v: number, every = labelEvery) => Math.abs(v / every - Math.round(v / every)) < 1e-6;
  const aiming = useRef<number | undefined>(undefined); // the pointer that is down; a second finger is ignored
  const at = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = svgPoint(e.currentTarget, e);
    return geo.invert(p.x, p.y);
  };
  const input: React.SVGProps<SVGSVGElement> = onPick
    ? {
        style: { cursor: "crosshair", touchAction: "none" },
        onPointerDown: (e) => {
          if (aiming.current !== undefined || e.button !== 0) return;
          aiming.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          onAim?.(at(e));
        },
        onPointerMove: (e) => {
          if (e.pointerId === aiming.current) onAim?.(at(e));
        },
        onPointerUp: (e) => {
          if (e.pointerId !== aiming.current) return;
          aiming.current = undefined;
          onAim?.(undefined);
          onPick(at(e));
        },
        onPointerCancel: (e) => {
          if (e.pointerId !== aiming.current) return;
          aiming.current = undefined;
          onAim?.(undefined);
        },
      }
    : {};
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height="100%"
      role={onPick ? "application" : "img"}
      aria-label={label ?? (axes ? `coordinate grid, x from ${x0} to ${x1}, y from ${y0} to ${y1}` : "grid")}
      {...input}
    >
      <rect x={0} y={0} width={W} height={H} fill="#fff" />
      {g.dots
        ? xs.flatMap((x) => ys.map((y) => <circle key={`${x},${y}`} cx={X(x)} cy={Y(y)} r={3.5} fill={C.soft} />))
        : [
            ...xs.map((x) => <line key={`x${x}`} x1={X(x)} x2={X(x)} y1={Y(y0)} y2={Y(y1)} stroke="#dbe2ea" strokeWidth={x === ax && axes ? 0 : 1.5} />),
            ...ys.map((y) => <line key={`y${y}`} x1={X(x0)} x2={X(x1)} y1={Y(y)} y2={Y(y)} stroke="#dbe2ea" strokeWidth={y === ay && axes ? 0 : 1.5} />),
          ]}
      {axes && (
        <g>
          <line x1={X(x0)} x2={X(x1) + 14} y1={Y(ay)} y2={Y(ay)} stroke={C.ink} strokeWidth={3} />
          <line x1={X(ax)} x2={X(ax)} y1={Y(y0)} y2={Y(y1) - 14} stroke={C.ink} strokeWidth={3} />
          <text {...(g.fit && g.xLabel ? { x: X(x1) + 14, y: Y(ay) + 42, textAnchor: "end" } : { x: X(x1) + 20, y: Y(ay) + 6 })} fontSize={18} fontWeight={800} fontStyle="italic" fill={C.ink}>
            {g.xLabel ?? "x"}
          </text>
          <text x={X(ax) + 8} y={Y(y1) - 18} fontSize={18} fontWeight={800} fontStyle="italic" fill={C.ink}>
            {g.yLabel ?? "y"}
          </text>
          {xs.filter((v) => isLabel(v) && v !== ax).map((v) => (
            <text key={`lx${v}`} x={X(v)} y={Y(ay) + 22} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.ink}>
              {v}
            </text>
          ))}
          {ys.filter((v) => isLabel(v, yLabelEvery) && v !== ay).map((v) => (
            <text key={`ly${v}`} x={X(ax) - 8} y={Y(v) + 5} textAnchor="end" fontSize={15} fontWeight={700} fill={C.ink}>
              {v}
            </text>
          ))}
          <text x={X(ax) - 8} y={Y(ay) + 20} textAnchor="end" fontSize={15} fontWeight={700} fill={C.ink}>
            {ax === 0 && ay === 0 ? 0 : ""}
          </text>
        </g>
      )}
      <defs>
        <clipPath id={clipId}>
          <rect x={X(x0)} y={Y(y1)} width={X(x1) - X(x0)} height={Y(y0) - Y(y1)} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {(g.shade ?? []).map((sh, i) => {
          const f = compileFn(sh.fn, sh.angle);
          const f2 = sh.fn2 ? compileFn(sh.fn2, sh.angle) : () => 0;
          const [a, b] = [Math.min(sh.from, sh.to), Math.max(sh.from, sh.to)];
          const n = 200;
          const xsS = Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);
          const top = xsS.map((x) => `${X(x)},${Y(clampY(f(x)))}`);
          const bottom = xsS.reverse().map((x) => `${X(x)},${Y(clampY(f2(x)))}`);
          return <polygon key={`sh${i}`} points={[...top, ...bottom].join(" ")} fill={TONES[sh.tone ?? "a"][1]} stroke="none" />;
        })}
        {(g.strips ?? []).flatMap((st, i) =>
          strips(compileFn(st.fn, st.angle), st.from, st.to, st.n, st.rule).map((q, j) => (
            <polygon key={`st${i}-${j}`} points={q.map((p) => `${X(p.x)},${Y(clampY(p.y))}`).join(" ")} fill="#fb923c26" stroke={C.oneDark} strokeWidth={2} />
          )),
        )}
        {(g.asymptotes ?? []).map((as, i) =>
          as.x !== undefined ? (
            <line key={`as${i}`} x1={X(as.x)} x2={X(as.x)} y1={Y(y0)} y2={Y(y1)} stroke={C.soft} strokeWidth={2.5} strokeDasharray="8 7" />
          ) : as.y !== undefined ? (
            <line key={`as${i}`} x1={X(x0)} x2={X(x1)} y1={Y(as.y)} y2={Y(as.y)} stroke={C.soft} strokeWidth={2.5} strokeDasharray="8 7" />
          ) : null,
        )}
        {(g.circles ?? []).map((c, i) => (
          <circle key={`ci${i}`} cx={X(c.centre.x)} cy={Y(c.centre.y)} r={X(c.r) - X(0)} fill="none" stroke={C.pipDark} strokeWidth={3.5} strokeDasharray={c.dashed ? "10 8" : undefined} />
        ))}
        {(g.curves ?? []).map((cv, i) => {
          const f = compileFn(cv.fn, cv.angle);
          const [a, b] = cv.domain ?? [x0, x1];
          const pieces = samplePieces(f, Math.max(a, x0), Math.min(b, x1), { y0, y1 });
          const colour = TONES[cv.tone ?? "a"][0];
          return (
            <g key={`cv${i}`}>
              {pieces.map((pc, j) => (
                <polyline
                  key={j}
                  points={pc.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")}
                  className="grid-curve"
                  fill="none"
                  stroke={colour}
                  strokeWidth={3.5}
                  strokeLinejoin="round"
                  strokeDasharray={cv.dashed ? "10 8" : undefined}
                />
              ))}
            </g>
          );
        })}
      </g>
      {(g.curves ?? []).map((cv, i) => {
        if (!cv.label) return null;
        const f = compileFn(cv.fn, cv.angle);
        const [a, b] = cv.domain ?? [x0, x1];
        // label near the right-most visible point of the curve
        for (let k = 0; k <= 40; k++) {
          const x = Math.min(b, x1) - ((Math.min(b, x1) - Math.max(a, x0)) * k) / 40;
          const y = f(x);
          if (Number.isFinite(y) && y >= y0 && y <= y1)
            return (
              <text key={`cvl${i}`} x={X(x) - 6} y={Y(y) - 10} textAnchor="end" fontSize={18} fontWeight={800} fontStyle="italic" fill={TONES[cv.tone ?? "a"][0]} className="grid-curve-label">
                {cv.label}
              </text>
            );
        }
        return null;
      })}
      {(g.circles ?? []).map((c, i) =>
        c.label ? (
          <text key={`cil${i}`} x={X(c.centre.x + c.r * 0.72) + 6} y={Y(c.centre.y + c.r * 0.72) - 6} fontSize={18} fontWeight={800} fill={C.pipDark}>
            {c.label}
          </text>
        ) : null,
      )}
      {(g.polygons ?? []).map((p, i) => {
        const [stroke, fill] = TONES[p.tone ?? "a"];
        const pts = p.points.map((q) => `${X(q.x)},${Y(q.y)}`).join(" ");
        const c = p.points.reduce((acc, q) => ({ x: acc.x + q.x / p.points.length, y: acc.y + q.y / p.points.length }), { x: 0, y: 0 });
        return (
          <g key={`p${i}`}>
            {p.closed === false ? <polyline points={pts} fill="none" stroke={stroke} strokeWidth={4} /> : <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={4} />}
            {p.label && (
              <text x={X(c.x)} y={Y(c.y) + 7} textAnchor="middle" fontSize={20} fontWeight={900} fill={stroke}>
                {p.label}
              </text>
            )}
          </g>
        );
      })}
      {(g.lines ?? []).map((l, i) => {
        const [a, b] = l.extend ? extendLine(g, l.from, l.to) : [l.from, l.to];
        return (
          <g key={`l${i}`}>
            <line x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)} stroke={C.pipDark} strokeWidth={4} strokeDasharray={l.dashed ? "10 8" : undefined} />
            {l.arrow && (() => {
              const dx = X(b.x) - X(a.x);
              const dy = Y(b.y) - Y(a.y);
              const L = Math.hypot(dx, dy) || 1;
              const [ux, uy] = [dx / L, dy / L];
              const [tx, ty] = [X(b.x) - ux * 16, Y(b.y) - uy * 16];
              return <polygon points={`${X(b.x)},${Y(b.y)} ${tx - uy * 8},${ty + ux * 8} ${tx + uy * 8},${ty - ux * 8}`} fill={C.pipDark} />;
            })()}
            {l.label && (
              <text x={X(b.x) - 6} y={Y(b.y) - 10} textAnchor="end" fontSize={18} fontWeight={800} fill={C.pipDark}>
                {l.label}
              </text>
            )}
          </g>
        );
      })}
      {(g.points ?? []).map((p, i) => (
        <g key={`pt${i}`}>
          <circle cx={X(p.x)} cy={Y(p.y)} r={7} fill={C.ink} />
          {p.label && (
            <text x={X(p.x) + 10} y={Y(p.y) - 10} fontSize={20} fontWeight={900} fill={C.ink}>
              {p.label}
            </text>
          )}
        </g>
      ))}
      {children?.(geo)}
      {cursor && (
        <g pointerEvents="none">
          <circle cx={X(cursor.x)} cy={Y(cursor.y)} r={14} fill="none" stroke={C.gold} strokeWidth={4} />
          <circle cx={X(cursor.x)} cy={Y(cursor.y)} r={3} fill={C.gold} />
        </g>
      )}
    </svg>
  );
}

export { extendLine };
