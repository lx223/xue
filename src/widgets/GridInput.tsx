// Tap-to-place points on a grid, shared by plot-point, graph-draw and shape-draw.
// Pointer: tap snaps to the nearest grid point; tapping a placed point removes it. Hold and slide to aim: crosshairs
// show the point under the finger, and lifting places it.
// Keyboard: focus the grid, arrows move a cursor, Enter/Space places or removes, Backspace undoes.
import { useState } from "react";
import type { GridSpec } from "../core/content/types";
import { clampTo, extendLine, GridSVG, snapTo } from "../visuals/grid";
import { C } from "../visuals/palette";

export type Pt = { x: number; y: number };
export type Draw = "points" | "path" | "polygon" | "line" | "graph";

const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

/** Toggle a snapped point in the list (add at the end, or remove if already there). */
export function togglePoint(pts: Pt[], p: Pt, max: number): Pt[] {
  const i = pts.findIndex((q) => same(q, p));
  if (i >= 0) return pts.filter((_, j) => j !== i);
  if (pts.length >= max) return max === 1 ? [p] : pts;
  return [...pts, p];
}

export function GridInput({
  grid,
  points,
  onChange,
  snap = 1,
  snapY = snap,
  max = 20,
  draw = "points",
  labels,
  coords = true,
}: {
  grid: GridSpec;
  points: Pt[];
  onChange: (pts: Pt[]) => void;
  snap?: number;
  /** The snap up and down, when the two axes have different scales. */
  snapY?: number;
  max?: number;
  draw?: Draw;
  labels?: string[];
  /** false (round 9, KS1): describe places as "3 across, 2 up" instead of "(3, 2)". */
  coords?: boolean;
}) {
  const where = (p: Pt) => (coords ? `(${p.x}, ${p.y})` : `${p.x - grid.x[0] + 1} across, ${p.y - grid.y[0] + 1} up`);
  const [cursor, setCursor] = useState<Pt | undefined>(undefined);
  const [aim, setAim] = useState<Pt | undefined>(undefined);
  const snapPt = (p: Pt): Pt => ({ x: clampTo(snapTo(p.x, snap), grid.x), y: clampTo(snapTo(p.y, snapY), grid.y) });
  const tap = (p: Pt) => onChange(togglePoint(points, snapPt(p), max));
  const start = (): Pt => ({ x: clampTo(0, grid.x), y: clampTo(0, grid.y) });
  const shown = draw === "graph" ? [...points].sort((a, b) => a.x - b.x) : points;
  return (
    <div
      className="visual v-grid w-grid-input"
      tabIndex={0}
      role="application"
      aria-label={`grid: ${points.length} point${points.length === 1 ? "" : "s"} placed${points.length ? `: ${points.map(where).join(", ")}` : ""}. Arrow keys move, Enter places.`}
      onKeyDown={(e) => {
        const c = cursor ?? start();
        const mv = (dx: number, dy: number) => setCursor(snapPt({ x: c.x + dx * snap, y: c.y + dy * snapY }));
        if (e.key === "ArrowLeft") mv(-1, 0);
        else if (e.key === "ArrowRight") mv(1, 0);
        else if (e.key === "ArrowUp") mv(0, 1);
        else if (e.key === "ArrowDown") mv(0, -1);
        else if (e.key === "Enter" || e.key === " ") {
          if (!cursor) setCursor(c);
          else tap(c);
        } else if (e.key === "Backspace") onChange(points.slice(0, -1));
        else return;
        e.preventDefault();
      }}
      onBlur={() => setCursor(undefined)}
    >
      <GridSVG grid={grid} onPick={tap} onAim={(p) => setAim(p && snapPt(p))} cursor={cursor}>
        {({ X, Y }) => (
          <g pointerEvents="none">
            {aim && (
              <g className="grid-aim" stroke={C.gold} strokeWidth={4}>
                <line x1={X(aim.x)} x2={X(aim.x)} y1={Y(grid.y[0])} y2={Y(grid.y[1])} />
                <line x1={X(grid.x[0])} x2={X(grid.x[1])} y1={Y(aim.y)} y2={Y(aim.y)} />
                <circle cx={X(aim.x)} cy={Y(aim.y)} r={12} fill="none" />
              </g>
            )}
            {draw === "line" && points.length >= 2 && (() => {
              const [a, b] = extendLine(grid, points[0], points[1]);
              return <line x1={X(a.x)} y1={Y(a.y)} x2={X(b.x)} y2={Y(b.y)} stroke={C.oneDark} strokeWidth={4} />;
            })()}
            {(draw === "path" || draw === "polygon" || draw === "graph") && shown.length >= 2 && (
              <polyline
                points={[...shown, ...(draw === "polygon" && shown.length >= 3 ? [shown[0]] : [])].map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")}
                fill={draw === "polygon" && shown.length >= 3 ? "#fb923c33" : "none"}
                stroke={C.oneDark}
                strokeWidth={4}
                strokeLinejoin="round"
              />
            )}
            {points.map((p, i) => (
              <g key={`${p.x},${p.y}`}>
                <circle cx={X(p.x)} cy={Y(p.y)} r={9} fill={C.one} stroke={C.oneDark} strokeWidth={3} />
                {(labels?.[i] || draw === "polygon" || draw === "path") && (
                  <text x={X(p.x) + 12} y={Y(p.y) - 12} fontSize={18} fontWeight={900} fill={C.oneDark}>
                    {labels?.[i] ?? String.fromCharCode(65 + i)}
                  </text>
                )}
              </g>
            ))}
          </g>
        )}
      </GridSVG>
    </div>
  );
}
