// Round 8: lines of symmetry in the shape facts agree with the drawings (any axis through the centre that maps
// the drawn corners onto themselves counts), and shapeFact exposes them to templates.
import { describe, expect, it } from "vitest";
import { SHAPE_FACTS, shapeFact } from "../src/core/content/shape-facts";
import { evaluate } from "../src/core/items/expr";
import { POLY } from "../src/visuals/shapes2d";

type P = number[];

/** Mirror lines of a polygon: axes through its centre and a corner or a side's midpoint that map the corners onto themselves. */
export function mirrorLines(pts: P[]): number {
  const n = pts.length;
  const c = [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
  const size = Math.max(...pts.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1])));
  const candidates = pts.flatMap((p, i) => {
    const q = pts[(i + 1) % n];
    return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]];
  });
  const axes: number[] = [];
  for (const p of candidates) {
    const dx = p[0] - c[0];
    const dy = p[1] - c[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) continue;
    const angle = ((Math.atan2(dy, dx) % Math.PI) + Math.PI) % Math.PI;
    if (axes.some((a) => Math.abs(a - angle) < 1e-3 || Math.abs(Math.abs(a - angle) - Math.PI) < 1e-3)) continue;
    const u = [dx / len, dy / len];
    const mirrored = pts.map((q) => {
      const v = [q[0] - c[0], q[1] - c[1]];
      const d = v[0] * u[0] + v[1] * u[1];
      return [c[0] + 2 * d * u[0] - v[0], c[1] + 2 * d * u[1] - v[1]];
    });
    if (mirrored.every((r) => pts.some((q) => Math.hypot(q[0] - r[0], q[1] - r[1]) < size * 0.01))) axes.push(angle);
  }
  return axes.length;
}

describe("lines of symmetry: facts match the drawings", () => {
  for (const [name, pts] of Object.entries(POLY)) {
    it(name, () => {
      expect(SHAPE_FACTS[name as keyof typeof SHAPE_FACTS].symmetryLines, `${name} symmetryLines`).toBe(mirrorLines(pts!));
    });
  }
  it("every 2-D shape but the circle has a count; solids have none", () => {
    for (const [name, f] of Object.entries(SHAPE_FACTS)) {
      if (f.dims === 3) expect(f.symmetryLines, name).toBeUndefined();
      else if (name !== "circle") expect(f.symmetryLines, name).toBeGreaterThanOrEqual(0);
    }
    expect(shapeFact("circle", "symmetryLines")).toBeNull();
  });
  it("templates read them", () => {
    expect(evaluate("shapeFact('rectangle', 'symmetryLines')", {})).toBe(2);
    expect(evaluate("shapeFact('square', 'symmetryLines')", {})).toBe(4);
    expect(evaluate("shapeFact('parallelogram', 'symmetryLines')", {})).toBe(0);
  });
  it("the checker itself: a square has 4, a 1×2 rectangle 2, a scalene triangle 0", () => {
    expect(mirrorLines([[0, 0], [1, 0], [1, 1], [0, 1]])).toBe(4);
    expect(mirrorLines([[0, 0], [2, 0], [2, 1], [0, 1]])).toBe(2);
    expect(mirrorLines([[0, 0], [6, 0], [1, 3]])).toBe(0);
    expect(mirrorLines([[0, 0], [5, 0], [1, 3]])).toBe(1); // sides 5, 5, √10: isosceles
  });
});
