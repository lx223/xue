// The solids children turn and count, as points and faces. Edges and vertices are worked out from the faces, so they
// can't disagree with them. tests/solids.test.ts checks the counts against shape-facts.ts.
import { dot, facing, middle, sub, type V3 } from "./geometry";

export const SOLID_NAMES = ["cube", "cuboid", "square-pyramid", "triangular-pyramid", "triangular-prism", "pentagonal-prism", "hexagonal-prism", "cylinder", "cone"] as const;
export type SolidName = (typeof SOLID_NAMES)[number];

export const PARTS = ["faces", "edges", "vertices"] as const;
export type Part = (typeof PARTS)[number];

export interface Solid {
  /** A curved face is many flat pieces with one `face` number. Corners go anticlockwise, seen from outside. */
  pieces: { corners: V3[]; face: number }[];
  /** The short lines that make each edge: one for a straight edge, many for a curved one. `sides` are the pieces it joins. */
  edges: { from: V3; to: V3; sides: [number, number] }[][];
  /** Each vertex, with the pieces that meet there. */
  vertices: { at: V3; sides: number[] }[];
  faces: number;
  /** How far the furthest point is from the middle. */
  radius: number;
}

const ROUND = 40; // flat pieces in a curved face

const ring = (n: number, r: number, y: number, from = 0): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (2 * Math.PI * i) / n;
    return [r * Math.sin(a), y, r * Math.cos(a)];
  });

/** Two ends the same, joined all the way round. */
function prism(base: V3[], height: number, curved = false): Solid {
  const [low, high] = [-height / 2, height / 2].map((y) => base.map(([x, , z]): V3 => [x, y, z]));
  const sides = base.map((_, i) => {
    const j = (i + 1) % base.length;
    return { corners: [low[i], low[j], high[j], high[i]], face: curved ? 2 : 2 + i };
  });
  return solid([{ corners: low, face: 0 }, { corners: high, face: 1 }, ...sides]);
}

/** A base, and a point above its middle. */
function pyramid(base: V3[], height: number, curved = false): Solid {
  const low = base.map(([x, , z]): V3 => [x, -height / 3, z]);
  const tip: V3 = [0, (height * 2) / 3, 0];
  const sides = low.map((p, i) => ({ corners: [p, low[(i + 1) % low.length], tip], face: curved ? 1 : 1 + i }));
  return solid([{ corners: low, face: 0 }, ...sides], curved ? [tip] : []);
}

const box = (w: number, h: number, d: number) => prism([[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]], h);

/** `tips`: vertices that aren't where three faces meet, like the point of a cone. */
function solid(rough: Solid["pieces"], tips: V3[] = []): Solid {
  const centre = middle(rough.flatMap((p) => p.corners));
  const pieces = rough.map((p) => (dot(facing(p.corners), sub(middle(p.corners), centre)) > 0 ? p : { ...p, corners: [...p.corners].reverse() }));

  const key = (p: V3) => p.map((x) => Math.round(x * 1e4) + 0).join();
  const lines = new Map<string, { from: V3; to: V3; sides: number[] }>();
  const points = new Map<string, { at: V3; sides: number[] }>();
  pieces.forEach(({ corners }, i) => {
    corners.forEach((from, k) => {
      const to = corners[(k + 1) % corners.length];
      const line = [key(from), key(to)].sort().join("|");
      lines.set(line, { from, to, sides: [...(lines.get(line)?.sides ?? []), i] });
      points.set(key(from), { at: from, sides: [...(points.get(key(from))?.sides ?? []), i] });
    });
  });

  // An edge is where two different faces meet.
  const edges = new Map<string, Solid["edges"][number]>();
  for (const { from, to, sides } of lines.values()) {
    const [a, b] = sides.map((i) => pieces[i].face).sort((x, y) => x - y);
    if (a === b) continue;
    const edge = edges.get(`${a}|${b}`) ?? [];
    edge.push({ from, to, sides: [sides[0], sides[1]] });
    edges.set(`${a}|${b}`, edge);
  }
  const isVertex = ({ at, sides }: { at: V3; sides: number[] }) => new Set(sides.map((i) => pieces[i].face)).size > 2 || tips.some((t) => key(t) === key(at));
  return {
    pieces,
    edges: [...edges.values()],
    vertices: [...points.values()].filter(isVertex),
    faces: new Set(pieces.map((p) => p.face)).size,
    radius: Math.max(...pieces.flatMap((p) => p.corners.map((c) => Math.hypot(...c)))),
  };
}

const MAKE: Record<SolidName, () => Solid> = {
  cube: () => box(2, 2, 2),
  cuboid: () => box(3, 1.6, 2),
  "square-pyramid": () => pyramid(ring(4, 1.5, 0, Math.PI / 4), 2.1),
  "triangular-pyramid": () => pyramid(ring(3, 1.5, 0), 1.5 * Math.SQRT2),
  "triangular-prism": () => prism(ring(3, 1.2, 0), 2.6),
  "pentagonal-prism": () => prism(ring(5, 1.2, 0), 2.2),
  "hexagonal-prism": () => prism(ring(6, 1.2, 0), 2.2),
  cylinder: () => prism(ring(ROUND, 1.1, 0), 2.4, true),
  cone: () => pyramid(ring(ROUND, 1.2, 0), 2.5, true),
};
const made = new Map<SolidName, Solid>();
export function solidFor(name: SolidName): Solid {
  const s = made.get(name) ?? MAKE[name]();
  made.set(name, s);
  return s;
}

export const countOf = (name: SolidName, part: Part): number => {
  const s = solidFor(name);
  return part === "faces" ? s.faces : s[part].length;
};

/** The name in words: "square-based pyramid". */
export const solidWords = (name: SolidName) =>
  name === "square-pyramid" ? "square-based pyramid" : name === "triangular-pyramid" ? "triangle-based pyramid" : name.replace("-", " ");
