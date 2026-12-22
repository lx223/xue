// Function plots for the grid: sample y = f(x) into SVG path pieces, broken at poles, gaps and where the
// curve leaves the view (so 1/x draws as two branches, and tan x doesn't get vertical joins).
import { evalMath, parseExpression, type MathNode } from "../core/grader/algebra";

export type Fn = (x: number) => number;

const cache = new Map<string, MathNode>();
/** Compile "x^2 - 3x + 2" to a function of x (NaN where undefined or unreadable). */
export function compileFn(src: string, angle?: "deg" | "rad"): Fn {
  const key = `${angle ?? "rad"}|${src}`;
  let node = cache.get(key);
  if (!node) {
    try {
      node = parseExpression(src, ["x"], { angle });
    } catch {
      return () => NaN;
    }
    if (cache.size > 500) cache.clear();
    cache.set(key, node);
  }
  const n = node;
  return (x) => evalMath(n, { x });
}

/**
 * Sample f on [a, b] into polyline pieces (in maths coordinates). A piece ends where f is undefined, or jumps
 * across the view between neighbouring samples (a pole), and points far outside the view are clamped just past it.
 */
export function samplePieces(f: Fn, a: number, b: number, view: { y0: number; y1: number }, n = 480): { x: number; y: number }[][] {
  const pieces: { x: number; y: number }[][] = [];
  const span = view.y1 - view.y0;
  const lo = view.y0 - span;
  const hi = view.y1 + span;
  let cur: { x: number; y: number }[] = [];
  let prev: number | undefined;
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = f(x);
    const ok = Number.isFinite(y);
    const jump = ok && prev !== undefined && Math.abs(y - prev) > 2 * span && Math.sign(y - (view.y0 + view.y1) / 2) !== Math.sign(prev - (view.y0 + view.y1) / 2);
    if (!ok || jump) {
      if (cur.length > 1) pieces.push(cur);
      cur = [];
    }
    if (ok) cur.push({ x, y: Math.min(hi, Math.max(lo, y)) });
    prev = ok ? y : undefined;
  }
  if (cur.length > 1) pieces.push(cur);
  return pieces;
}

/** Strips under f for area estimates: rectangles (left, right, mid) or trapezia, as polygons. */
export function strips(f: Fn, a: number, b: number, n: number, rule: "left" | "right" | "mid" | "trapezium" = "left"): { x: number; y: number }[][] {
  const h = (b - a) / n;
  return Array.from({ length: n }, (_, i) => {
    const x0 = a + i * h;
    const x1 = x0 + h;
    if (rule === "trapezium") return [{ x: x0, y: 0 }, { x: x0, y: f(x0) }, { x: x1, y: f(x1) }, { x: x1, y: 0 }];
    const y = f(rule === "left" ? x0 : rule === "right" ? x1 : x0 + h / 2);
    return [{ x: x0, y: 0 }, { x: x0, y }, { x: x1, y }, { x: x1, y: 0 }];
  });
}
