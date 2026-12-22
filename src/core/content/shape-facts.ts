// What we teach about each library shape. tests/shapes.test.ts checks every entry against the drawn geometry
// in src/visuals/shapes2d.tsx (sides, right angles, parallel sides, edges / vertices / faces), so a picture can't
// disagree with a fact. Packs can read these with the template function shapeFact(name, key).
//
// House conventions (KS1): `sides` counts straight sides; curved sides are counted separately (a circle has
// 0 straight sides, 1 curved side, 0 vertices). For solids, `vertices` includes a cone's apex; a cylinder has
// 2 curved edges, 0 vertices; faces count flat and curved faces (curvedFaces says how many are curved).
// Lines of symmetry are for the shape as drawn: the library right-triangle is scalene (0 lines); a circle has
// infinitely many, so shapeFact('circle', 'symmetryLines') is null — say "lots" / "infinitely many" in text.
// Where schools differ (circle "1 side"), packs should accept both answers.
import type { ShapeName } from "./types";

export interface ShapeFacts {
  dims: 2 | 3;
  sides?: number; // straight sides (2D)
  curvedSides?: number;
  vertices: number;
  rightAngles?: number; // interior right angles (2D)
  parallelPairs?: number; // pairs of parallel sides (2D)
  symmetryLines?: number; // lines of symmetry of the shape as drawn (2D); a circle has infinitely many, so none is given
  faces?: number;
  curvedFaces?: number;
  edges?: number;
  curvedEdges?: number;
}

const poly = (n: number, rightAngles: number, parallelPairs: number, symmetryLines: number): ShapeFacts => ({ dims: 2, sides: n, curvedSides: 0, vertices: n, rightAngles, parallelPairs, symmetryLines });

export const SHAPE_FACTS: Record<ShapeName, ShapeFacts> = {
  circle: { dims: 2, sides: 0, curvedSides: 1, vertices: 0, rightAngles: 0 },
  semicircle: { dims: 2, sides: 1, curvedSides: 1, vertices: 2, rightAngles: 0, symmetryLines: 1 },
  oval: { dims: 2, sides: 0, curvedSides: 1, vertices: 0, rightAngles: 0, symmetryLines: 2 },
  heart: { dims: 2, sides: 0, curvedSides: 2, vertices: 2, symmetryLines: 1 },
  triangle: poly(3, 0, 0, 3),
  "right-triangle": poly(3, 1, 0, 0),
  "isosceles-triangle": poly(3, 0, 0, 1),
  "scalene-triangle": poly(3, 0, 0, 0),
  square: poly(4, 4, 2, 4),
  rectangle: poly(4, 4, 2, 2),
  rhombus: poly(4, 0, 2, 2),
  parallelogram: poly(4, 0, 2, 0),
  trapezium: poly(4, 0, 1, 1),
  kite: poly(4, 0, 0, 1),
  pentagon: poly(5, 0, 0, 5),
  hexagon: poly(6, 0, 3, 6),
  heptagon: poly(7, 0, 0, 7),
  octagon: poly(8, 0, 4, 8),
  decagon: poly(10, 0, 5, 10),
  star: { dims: 2, sides: 10, curvedSides: 0, vertices: 10, rightAngles: 0, symmetryLines: 5 },
  cross: { dims: 2, sides: 12, curvedSides: 0, vertices: 12, rightAngles: 8, symmetryLines: 4 },
  arrow: { dims: 2, sides: 7, curvedSides: 0, vertices: 7, rightAngles: 2, symmetryLines: 1 },
  cube: { dims: 3, faces: 6, curvedFaces: 0, edges: 12, curvedEdges: 0, vertices: 8 },
  cuboid: { dims: 3, faces: 6, curvedFaces: 0, edges: 12, curvedEdges: 0, vertices: 8 },
  "square-pyramid": { dims: 3, faces: 5, curvedFaces: 0, edges: 8, curvedEdges: 0, vertices: 5 },
  "triangular-pyramid": { dims: 3, faces: 4, curvedFaces: 0, edges: 6, curvedEdges: 0, vertices: 4 },
  "triangular-prism": { dims: 3, faces: 5, curvedFaces: 0, edges: 9, curvedEdges: 0, vertices: 6 },
  "hexagonal-prism": { dims: 3, faces: 8, curvedFaces: 0, edges: 18, curvedEdges: 0, vertices: 12 },
  sphere: { dims: 3, faces: 1, curvedFaces: 1, edges: 0, curvedEdges: 0, vertices: 0 },
  hemisphere: { dims: 3, faces: 2, curvedFaces: 1, edges: 1, curvedEdges: 1, vertices: 0 },
  cylinder: { dims: 3, faces: 3, curvedFaces: 1, edges: 2, curvedEdges: 2, vertices: 0 },
  cone: { dims: 3, faces: 2, curvedFaces: 1, edges: 1, curvedEdges: 1, vertices: 1 },
};

/** shapeFact('kite', 'rightAngles') → 0. Unknown shape or key → null. */
export function shapeFact(name: string, key: string): number | null {
  const f = (SHAPE_FACTS as Record<string, ShapeFacts | undefined>)[name];
  const v = f && (f as unknown as Record<string, unknown>)[key];
  return typeof v === "number" ? v : null;
}
