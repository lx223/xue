// Flat shapes and solids for the sorting games. A flat shape is drawn from its corners, and what a child can find out about it
// (sides, square corners, sides of the same length, gaps) is worked out from them, so the picture and the facts always agree.
import type { ShapeName } from "../content/types";

export type Dot = [number, number];
export interface Flat {
  name: string;
  fill: string;
  /** The corners, in a box of 100 by 100. */
  at?: Dot[];
  /** Round shapes: an SVG path, with this many straight sides. */
  path?: string;
  straight?: number;
  /** The last side isn't there, or only this much of it is. */
  open?: number;
  /** What is painted on it, when it is a real thing. */
  paint?: { d: string; fill?: string; stroke?: string }[];
}
const FILL = { red: "#f87171", pink: "#f9a8d4", blue: "#7dd3fc", green: "#86efac", yellow: "#fde047", orange: "#fdba74", purple: "#c4b5fd", brown: "#d6a77a", grey: "#cbd5e1", white: "#ffffff" };
type Colour = keyof typeof FILL;
const dots = (t: string): Dot[] => t.split(" ").map((p) => p.split(",").map(Number) as Dot);
const shape = (colour: Colour, at: string, more?: Partial<Flat>): Flat => ({ name: `${colour} shape`, fill: FILL[colour], at: dots(at), ...more });
const curve = (colour: Colour, path: string, more?: Partial<Flat>): Flat => ({ name: `${colour} shape`, fill: FILL[colour], path, straight: 0, ...more });
const real = (name: string, at: string, fill: string, paint?: Flat["paint"]): Flat => ({ name, fill, at: dots(at), paint });
const ring = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;
const OCTAGON = "33,10 67,10 90,33 90,67 67,90 33,90 10,67 10,33";
const HEXAGON = "28,12 72,12 94,50 72,88 28,88 6,50";

export const FLATS: Record<string, Flat> = {
  circle: curve("pink", ring(50, 50, 40)),
  oval: curve("purple", "M6 50 A44 27 0 1 1 94 50 A44 27 0 1 1 6 50Z"),
  semicircle: curve("brown", "M8 70 A42 42 0 0 1 92 70Z", { straight: 1 }),
  triangle: shape("blue", "50,12 94,88 6,88"),
  "triangle-down": shape("green", "6,14 94,14 50,90"),
  "triangle-thin": shape("red", "50,4 70,94 30,94"),
  "triangle-right": shape("purple", "14,14 90,88 14,88"),
  "triangle-wonky": shape("grey", "8,80 70,14 94,86"),
  square: shape("yellow", "15,15 85,15 85,85 15,85"),
  "square-small": shape("pink", "30,30 70,30 70,70 30,70"),
  "square-tilted": shape("blue", "50,4 96,50 50,96 4,50"),
  rectangle: shape("green", "6,28 94,28 94,72 6,72"),
  "rectangle-tall": shape("orange", "32,6 68,6 68,94 32,94"),
  "rectangle-tilted": shape("pink", "31,5 95,69 69,95 5,31"),
  rhombus: shape("pink", "50,6 80,50 50,94 20,50"),
  parallelogram: shape("grey", "30,26 96,26 70,74 4,74"),
  kite: shape("red", "50,6 84,36 50,96 16,36"),
  trapezium: shape("brown", "32,24 68,24 94,76 6,76"),
  pentagon: shape("red", "50,8 92,39 76,88 24,88 8,39"),
  "pentagon-house": shape("pink", "50,8 88,44 88,92 12,92 12,44"),
  hexagon: shape("orange", HEXAGON),
  "hexagon-bent": shape("blue", "12,10 50,10 50,52 90,52 90,90 12,90"),
  octagon: shape("purple", OCTAGON),
  "open-square": shape("grey", "15,85 15,15 85,15 85,85", { open: 0.72 }),
  "open-triangle": shape("brown", "88,88 50,12 12,88", { open: 0 }),
  "open-curve": curve("blue", "M50 26 C38 4 8 10 12 40 C14 60 34 78 50 90 C66 78 86 60 88 40 C90 24 78 14 66 16", { open: 0 }),
  blob: curve("orange", "M50 28 C38 4 8 10 12 40 C14 60 34 78 50 90 C66 78 86 60 88 40 C92 10 62 4 50 28Z"),

  clock: { name: "clock", fill: "#fff", path: ring(50, 50, 42), straight: 0, paint: [{ d: "M50 50 V24 M50 50 H68", stroke: "#1e293b" }, { d: "M50 14 v6 M50 80 v6 M14 50 h6 M80 50 h6", stroke: "#64748b" }] },
  plate: { name: "plate", fill: "#e0f2fe", path: ring(50, 50, 42), straight: 0, paint: [{ d: ring(50, 50, 26), stroke: "#7dd3fc" }] },
  button: { name: "button", fill: "#fca5a5", path: ring(50, 50, 36), straight: 0, paint: [{ d: `${ring(40, 40, 4)} ${ring(60, 40, 4)} ${ring(40, 60, 4)} ${ring(60, 60, 4)}`, fill: "#7f1d1d" }] },
  door: real("door", "28,6 72,6 72,94 28,94", "#d6a77a", [{ d: "M36 14 h28 v28 h-28Z M36 52 h28 v32 h-28Z", stroke: "#854d0e" }, { d: ring(66, 50, 3), fill: "#facc15" }]),
  poster: real("poster", "8,24 92,24 92,76 8,76", "#fef9c3", [{ d: ring(30, 48, 12), fill: "#fb923c" }, { d: "M50 40 h32 M50 52 h32 M50 64 h22", stroke: "#64748b" }]),
  tile: real("floor tile", "14,14 86,14 86,86 14,86", "#bbf7d0", [{ d: "M50 26 L74 50 L50 74 L26 50Z", fill: "#16a34a" }]),
  cracker: real("cracker", "18,18 82,18 82,82 18,82", "#fcd9a0", [{ d: [34, 50, 66].flatMap((x) => [34, 50, 66].map((y) => ring(x, y, 3))).join(" "), fill: "#a16207" }]),
  "diamond-window": real("window", "50,5 95,50 50,95 5,50", "#bae6fd", [{ d: "M27.5 27.5 L72.5 72.5 M72.5 27.5 L27.5 72.5", stroke: "#0369a1" }]),
  "road-sign": real("road sign", "50,10 95,88 5,88", "#fff", [{ d: "M50 24 L84 82 H16Z", stroke: "#dc2626" }, { d: "M50 42 V62", stroke: "#1e293b" }, { d: ring(50, 72, 3.4), fill: "#1e293b" }]),
  "sandwich-half": real("half a sandwich", "10,20 90,20 10,92", "#fde68a", [{ d: "M20 30 L66 30 L20 72Z", fill: "#fef9c3" }]),
  "stop-sign": real("stop sign", OCTAGON, "#dc2626", [{ d: "M24 42 h-8 v8 h8 v9 h-8 M29 42 h11 M34.500 42 v17 M45 42 h10 v17 h-10Z M61 59 v-17 h10 v9 h-10", stroke: "#fff" }]),
  honeycomb: real("honeycomb cell", HEXAGON, "#fbbf24", [{ d: "M35 26 L64 26 L79 50 L64 74 L35 74 L21 50Z", fill: "#f59e0b" }]),
};

const long = ([ax, ay]: Dot, [bx, by]: Dot) => Math.hypot(ax - bx, ay - by);
const square = (a: Dot, b: Dot, c: Dot) => Math.abs((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) < 0.02 * long(a, b) * long(b, c);
/** What can be found out about a flat shape: how many straight sides, square corners (none, some or all), equal sides, and any gap. */
export function factsOf({ at, straight = 0, open }: Flat): Record<string, string> {
  const flat = { room: "flat", solid: "none", joins: open === undefined ? "yes" : "no" };
  if (!at) return { ...flat, sides: straight ? "half" : "0", corners: "none", equal: "none", edge: "curved", shape: straight ? "other" : "round" };
  if (open !== undefined) return { ...flat, edge: "straight", shape: "corners" };
  const next = (i: number) => at[(i + 1) % at.length];
  const right = at.filter((p, i) => square(at.at(i - 1)!, p, next(i))).length;
  const sides = at.map((p, i) => long(p, next(i)));
  const same = Math.max(...sides) - Math.min(...sides) < 3;
  return {
    ...flat,
    edge: "straight",
    shape: "corners",
    sides: String(at.length),
    corners: right === 0 ? "none" : right === at.length ? "all" : "some",
    equal: same ? "yes" : new Set(sides.map((l) => Math.round(l / 3))).size === sides.length ? "no" : "some",
  };
}
/** The path to draw. An open shape stops part of the way along its last side. */
export function outline({ at, path, open }: Flat): string {
  if (path) return path;
  const [first, ...rest] = at!;
  const [lx, ly] = rest.at(-1)!;
  const way = `M${first.join(" ")} ${rest.map((p) => `L${p.join(" ")}`).join(" ")}`;
  return open === undefined ? `${way}Z` : `${way} L${lx + (first[0] - lx) * open} ${ly + (first[1] - ly) * open}`;
}

/** Solids: what they do, how many of each part they have, and the prints that their flat faces make. */
export const SOLIDS: Record<string, { looks: ShapeName; prints: ShapeName[]; facts: string }> = {
  cube: { looks: "cube", prints: ["square"], facts: "shape:corners roll:slides stack:yes surface:flat faces:6 edges:12 vertices:8 print:square" },
  cuboid: { looks: "cuboid", prints: ["rectangle"], facts: "roll:slides stack:yes surface:flat faces:6 edges:12 vertices:8 print:rectangle" },
  sphere: { looks: "sphere", prints: [], facts: "shape:round roll:rolls stack:no surface:curved faces:0 edges:0 vertices:0 print:nothing" },
  cylinder: { looks: "cylinder", prints: ["circle"], facts: "roll:rolls stack:yes surface:both faces:2 vertices:0 print:circle" },
  cone: { looks: "cone", prints: ["circle"], facts: "roll:rolls stack:no surface:both faces:1 print:circle" },
  pyramid: { looks: "square-pyramid", prints: ["square", "triangle"], facts: "roll:slides stack:no surface:flat faces:5 edges:8 vertices:5 print:square-triangle" },
  prism: { looks: "triangular-prism", prints: ["triangle", "rectangle"], facts: "roll:slides stack:yes surface:flat faces:5 edges:9 vertices:6 print:triangle-rectangle" },
  "hexagonal-prism": { looks: "hexagonal-prism", prints: ["hexagon", "rectangle"], facts: "roll:slides stack:yes surface:flat faces:8 edges:18 vertices:12 print:hexagon-rectangle" },
};
