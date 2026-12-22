// Every library shape's drawn geometry agrees with what we teach about it (SHAPE_FACTS): sides, right angles,
// parallel sides for 2D; edges, vertices, faces (Euler) for flat-faced solids. A picture can't contradict a fact.
import { SHAPE_FACTS, shapeFact } from "../src/core/content/shape-facts";
import { evaluate } from "../src/core/items/expr";
import { POLY, SOLIDS } from "../src/visuals/shapes2d";

type P = number[];
const sub = (a: P, b: P) => [a[0] - b[0], a[1] - b[1]];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1];
const cross = (a: P, b: P) => a[0] * b[1] - a[1] * b[0];
const unit = (a: P) => a.map((x) => x / Math.hypot(a[0], a[1]));

function polygonFacts(pts: P[]) {
  const n = pts.length;
  const area2 = pts.reduce((s, p, i) => s + cross(p, pts[(i + 1) % n]), 0); // orientation
  let rightAngles = 0;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i + n - 1) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const a = unit(sub(prev, cur));
    const b = unit(sub(next, cur));
    const convex = Math.sign(cross(sub(cur, prev), sub(next, cur))) === Math.sign(area2);
    if (convex && Math.abs(dot(a, b)) < 0.02) rightAngles++; // within about 1°
  }
  const sides = pts.map((p, i) => unit(sub(pts[(i + 1) % n], p)));
  let parallelPairs = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.abs(cross(sides[i], sides[j])) < 0.02) parallelPairs++;
  return { sides: n, vertices: n, rightAngles, parallelPairs };
}

describe("2D shapes: drawing matches facts", () => {
  for (const [name, pts] of Object.entries(POLY)) {
    it(name, () => {
      const f = SHAPE_FACTS[name as keyof typeof SHAPE_FACTS];
      const g = polygonFacts(pts!);
      expect(g.sides).toBe(f.sides);
      expect(g.vertices).toBe(f.vertices);
      if (f.rightAngles !== undefined) expect(g.rightAngles, "right angles").toBe(f.rightAngles);
      if (f.parallelPairs !== undefined) expect(g.parallelPairs, "pairs of parallel sides").toBe(f.parallelPairs);
    });
  }
  it("the kite has no right angle (review GS.1.k3, GS.4.k5)", () => {
    expect(polygonFacts(POLY.kite!).rightAngles).toBe(0);
    expect(evaluate("shapeFact('kite', 'rightAngles')", {})).toBe(0);
  });
});

describe("3D shapes: drawn edges match facts", () => {
  for (const [name, s] of Object.entries(SOLIDS)) {
    it(name, () => {
      const f = SHAPE_FACTS[name as keyof typeof SHAPE_FACTS];
      const key = (a: number, b: number) => [a, b].sort((x, y) => x - y).join("-");
      const keys = s!.edges.map(([a, b]) => key(a, b));
      expect(new Set(keys).size, "no edge drawn twice").toBe(keys.length);
      const used = new Set(s!.edges.flatMap(([a, b]) => [a, b]));
      expect(used.size, "every vertex is on an edge").toBe(s!.v.length);
      expect(keys.length, "edges").toBe(f.edges);
      expect(used.size, "vertices").toBe(f.vertices);
      expect(2 - used.size + keys.length, "faces (Euler: F = 2 − V + E)").toBe(f.faces);
    });
  }
  it("the hexagonal prism draws all 18 edges, 5 of them hidden (review GS.2.k2)", () => {
    expect(SOLIDS["hexagonal-prism"]!.edges).toHaveLength(18);
    expect(SOLIDS["hexagonal-prism"]!.edges.filter((e) => e[2])).toHaveLength(5);
  });
});

describe("facts table", () => {
  it("has a consistent entry for every shape", () => {
    for (const [name, f] of Object.entries(SHAPE_FACTS)) {
      if (f.dims === 2) expect(f.sides, name).toBeDefined();
      else if (f.curvedFaces === 0) expect(2 - f.vertices + f.edges!, name).toBe(f.faces);
    }
    expect(shapeFact("circle", "curvedSides")).toBe(1);
    expect(shapeFact("nope", "sides")).toBeNull();
  });
});
