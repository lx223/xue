// A pegboard with elastic bands: a shape, an angle or two lines whose corners sit on pegs. A child pulls a corner to another
// peg, and what can be said about it changes at once: its name, its right angles, its lines of symmetry. The pegs sit in
// squares or in triangles. Everything is worked out in whole numbers, so "equal" and "right angle" are never a guess.
import { s } from "../schema";

/** Column and row of a peg, from the top left. With `triangles`, every other row is half a step to the right. */
export type Peg = [number, number];
export type Pegs = "squares" | "triangles";
export type Figure = "shape" | "angle" | "lines";
export interface PegWork {
  /** The corners of the shape in order; for an angle `[end, corner, end]`; for lines the two ends of each. */
  at: Peg[];
}

export const SHAPE_NAMES = ["triangle", "square", "rectangle", "rhombus", "parallelogram", "trapezium", "kite", "quadrilateral", "pentagon", "hexagon"] as const;
export type ShapeName = (typeof SHAPE_NAMES)[number];
export const SIDES = ["equilateral", "isosceles", "scalene"] as const;
export const ANGLES = ["acute", "right", "obtuse", "straight", "reflex"] as const;
export type Angle = (typeof ANGLES)[number];
export const MEETINGS = ["parallel", "perpendicular", "neither"] as const;
/** What the board says about the figure while it changes. */
export const SAYS = ["name", "sides", "angles", "corners", "parallel", "symmetry", "regular", "angle", "degrees", "lines", "area", "perimeter"] as const;
export type Says = (typeof SAYS)[number];

/** One thing the figure must be. A square counts as a rectangle and a rhombus, and those as parallelograms. */
export interface PegGoal {
  name?: ShapeName;
  /** For a triangle: by its sides, and by its largest angle. */
  sides?: (typeof SIDES)[number];
  largest?: "acute" | "right" | "obtuse";
  /** This many right angles, pairs of parallel sides, or lines of symmetry. */
  right?: number;
  pairs?: number;
  symmetry?: number;
  /** All its sides are equal (or not), and it is regular (or not). */
  equal?: boolean;
  regular?: boolean;
  angle?: Angle;
  degrees?: number;
  meet?: (typeof MEETINGS)[number];
  area?: number;
  perimeter?: number;
  key?: string;
}
export interface PegProps {
  figure: Figure;
  pegs?: Pegs;
  /** Corners that can't be moved, by number. */
  fixed?: number[];
  says?: Says[];
}
export const COLS = 7;
export const ROWS = 6;

type V = [number, number];
/** Whole-number steps between two pegs. On triangles, along the row and along the slope. */
function step([c1, r1]: Peg, [c2, r2]: Peg, pegs: Pegs): V {
  if (pegs === "squares") return [c2 - c1, r2 - r1];
  const along = (c: number, r: number) => c - Math.floor(r / 2);
  return [along(c2, r2) - along(c1, r1), r2 - r1];
}
/** Twice the dot product, and the cross product in peg units: both whole numbers. The y axis points down. */
const dot = ([a, b]: V, [c, d]: V, pegs: Pegs) => 2 * (a * c + b * d) + (pegs === "triangles" ? a * d + b * c : 0);
const cross = ([a, b]: V, [c, d]: V) => a * d - b * c;

/** Where a peg is drawn, in steps between pegs. */
export const spot = ([c, r]: Peg, pegs: Pegs = "squares"): V => (pegs === "squares" ? [c, r] : [c + (r % 2) / 2, (r * Math.sqrt(3)) / 2]);

/** Do two sides touch or cross, other than at a corner they share? */
function clash(a: Peg, b: Peg, c: Peg, d: Peg, pegs: Pegs): boolean {
  const side = (p: Peg, q: Peg, r: Peg) => Math.sign(cross(step(p, q, pegs), step(p, r, pegs)));
  const on = (p: Peg, q: Peg, r: Peg) => side(p, q, r) === 0 && dot(step(r, p, pegs), step(r, q, pegs), pegs) <= 0;
  return (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) || on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b);
}
/** A real shape: no side crosses another, and every corner turns. */
export function isShape(at: Peg[], pegs: Pegs = "squares"): boolean {
  const n = at.length;
  const p = (i: number) => at[(i + n) % n];
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    if (!cross(step(p(i - 1), p(i), pegs), step(p(i), p(i + 1), pegs))) return false;
    for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i && clash(p(i), p(i + 1), p(j), p(j + 1), pegs)) return false;
  }
  return true;
}

export interface ShapeFacts {
  names: ShapeName[]; // the most exact name first
  sides?: (typeof SIDES)[number];
  corners: Angle[];
  parallel: [number, number][]; // pairs of sides; side i goes from corner i to the next
  /** Twice where each line of symmetry crosses the outline, as drawn: two points on the line. */
  symmetry: [V, V][];
  equalSides: number[]; // which group of equal sides each side is in, or -1
  equal: boolean;
  regular: boolean;
}
const kindOf = (d: number, turn: number): Angle => (turn < 0 ? "reflex" : turn === 0 ? (d > 0 ? "acute" : "straight") : d > 0 ? "acute" : d === 0 ? "right" : "obtuse");

export function shapeFacts(at: Peg[], pegs: Pegs = "squares"): ShapeFacts {
  const n = at.length;
  const p = (i: number) => at[((i % n) + n) % n];
  const side = at.map((_, i) => step(p(i), p(i + 1), pegs));
  const long = side.map((v) => dot(v, v, pegs));
  const turn = at.map((_, i) => cross(side[(i + n - 1) % n], side[i]));
  const way = Math.sign(turnSum(at, pegs));
  const open = at.map((_, i) => dot(step(p(i), p(i - 1), pegs), step(p(i), p(i + 1), pegs), pegs));
  const corners = at.map((_, i) => kindOf(open[i], turn[i] * way));
  const parallel: [number, number][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (cross(side[i], side[j]) === 0) parallel.push([i, j]);
  const symmetry: [V, V][] = [];
  for (let k = 0; k < n; k++) {
    const m = (i: number) => (((k - i) % n) + n) % n; // the corner that corner i folds on to
    if (!at.every((_, i) => long[i] === long[m(i + 1)] && open[i] === open[m(i)] && Math.sign(turn[i]) === Math.sign(turn[m(i)]))) continue;
    const mids = at.map((_, i) => [spot(p(i), pegs), spot(p(m(i)), pegs)].reduce(([x, y], [a, b]) => [x + a / 2, y + b / 2], [0, 0]) as V);
    const far = mids.find(([x, y]) => Math.hypot(x - mids[0][0], y - mids[0][1]) > 0.01);
    if (far) symmetry.push([mids[0], far]);
  }
  const same = [...new Set(long)].filter((l) => long.filter((x) => x === l).length > 1);
  const equal = new Set(long).size === 1;
  const regular = equal && new Set(open).size === 1 && new Set(turn.map(Math.sign)).size === 1;
  const names: ShapeName[] = [];
  if (n === 3) names.push("triangle");
  if (n === 4) {
    const rights = corners.every((c) => c === "right");
    const pairs = parallel.length;
    const kite = (long[0] === long[1] && long[2] === long[3]) || (long[1] === long[2] && long[3] === long[0]);
    if (rights && equal) names.push("square");
    if (rights) names.push("rectangle");
    if (equal) names.push("rhombus");
    if (kite && !equal && !corners.includes("reflex")) names.push("kite");
    if (pairs === 2) names.push("parallelogram");
    if (pairs === 1) names.push("trapezium");
    names.push("quadrilateral");
  }
  if (n === 5) names.push("pentagon");
  if (n === 6) names.push("hexagon");
  return { names, sides: n === 3 ? (equal ? "equilateral" : same.length ? "isosceles" : "scalene") : undefined, corners, parallel, symmetry, equalSides: long.map((l) => same.indexOf(l)), equal, regular };
}
/** Twice the area in peg units, and which way round the corners go. */
function turnSum(at: Peg[], pegs: Pegs): number {
  let sum = 0;
  for (let i = 1; i + 1 < at.length; i++) sum += cross(step(at[0], at[i], pegs), step(at[0], at[i + 1], pegs));
  return sum;
}
/** In small squares. */
export const area = (at: Peg[]) => Math.abs(turnSum(at, "squares")) / 2;
/** In sides of small squares, or nothing when a side slants. */
export function perimeter(at: Peg[]): number | undefined {
  const sides = at.map((p, i) => step(p, at[(i + 1) % at.length], "squares"));
  return sides.every(([x, y]) => !x || !y) ? sides.reduce((sum, [x, y]) => sum + Math.abs(x + y), 0) : undefined;
}

/** The angle from the first arm to the second, going clockwise. */
export function angleOf([a, o, b]: Peg[], pegs: Pegs = "squares"): { kind: Angle; degrees: number } {
  const [u, v] = [step(o, a, pegs), step(o, b, pegs)];
  const [[ux, uy], [vx, vy]] = [a, b].map((x) => { const [p, q] = [spot(x, pegs), spot(o, pegs)]; return [p[0] - q[0], p[1] - q[1]]; });
  const degrees = Math.round(((Math.atan2(vy, vx) - Math.atan2(uy, ux)) * 180) / Math.PI + 360) % 360;
  return { kind: kindOf(dot(u, v, pegs), cross(u, v)), degrees };
}
export function meeting([a, b, c, d]: Peg[], pegs: Pegs = "squares"): (typeof MEETINGS)[number] {
  const [u, v] = [step(a, b, pegs), step(c, d, pegs)];
  return cross(u, v) === 0 ? "parallel" : dot(u, v, pegs) === 0 ? "perpendicular" : "neither";
}
/** Can it stand on the board? */
export function holds({ at }: PegWork, { figure, pegs }: PegProps): boolean {
  const differ = (a: Peg, b: Peg) => a[0] !== b[0] || a[1] !== b[1];
  if (figure === "shape") return isShape(at, pegs);
  if (figure === "angle") return at.length === 3 && differ(at[0], at[1]) && differ(at[1], at[2]) && angleOf(at, pegs).degrees > 0;
  // Two lines on top of each other are one line.
  return at.length === 4 && differ(at[0], at[1]) && differ(at[2], at[3]) && (meeting(at, pegs) !== "parallel" || cross(step(at[0], at[1], pegs ?? "squares"), step(at[0], at[2], pegs ?? "squares")) !== 0);
}

export function pegIs(work: PegWork, g: PegGoal, spec: PegProps): boolean {
  if (!holds(work, spec)) return false;
  const { at } = work;
  if (spec.figure === "angle") {
    const a = angleOf(at, spec.pegs);
    return (!g.angle || a.kind === g.angle) && (!g.degrees || a.degrees === g.degrees);
  }
  if (spec.figure === "lines") return !g.meet || meeting(at, spec.pegs) === g.meet;
  const f = shapeFacts(at, spec.pegs);
  if (g.name && !f.names.includes(g.name)) return false;
  if (g.sides && f.sides !== g.sides) return false;
  if (g.largest && largest(f) !== g.largest) return false;
  if (g.right !== undefined && f.corners.filter((c) => c === "right").length !== g.right) return false;
  if (g.pairs !== undefined && f.parallel.length !== g.pairs) return false;
  if (g.symmetry !== undefined && f.symmetry.length !== g.symmetry) return false;
  if (g.equal !== undefined && f.equal !== g.equal) return false;
  if (g.regular !== undefined && f.regular !== g.regular) return false;
  if (g.area !== undefined && area(at) !== g.area) return false;
  return g.perimeter === undefined || perimeter(at) === g.perimeter;
}
export const largest = ({ corners }: ShapeFacts) => (["obtuse", "right"] as const).find((k) => corners.includes(k)) ?? "acute";

const plural = (n: number, one: string, many = `${one}s`) => `${n || "no"} ${n === 1 ? one : many}`;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const ANGLE_WORDS: Record<Angle, string> = { acute: "acute", right: "right angle", obtuse: "obtuse", straight: "straight line", reflex: "reflex" };
/** What the board says, one line for each thing. */
export function describe(work: PegWork, spec: PegProps): string[] {
  const says = spec.says ?? [];
  const { at } = work;
  if (!holds(work, spec)) return [spec.figure === "shape" ? `Oops! It isn't a shape with ${at.length} corners now.` : "Oops! One is on top of the other."];
  if (spec.figure === "angle") {
    const { kind, degrees } = angleOf(at, spec.pegs);
    // On these pegs an angle that rounds to a multiple of 45° is exactly that.
    const size = `${degrees % 45 ? "about " : ""}${degrees}°`;
    const line = [says.includes("angle") && ANGLE_WORDS[kind], says.includes("degrees") && size].filter(Boolean).join(", ");
    return line ? [cap(line)] : [];
  }
  if (spec.figure === "lines") return says.includes("lines") ? [{ parallel: "Parallel: they never meet", perpendicular: "Perpendicular: a square corner", neither: "They will meet, but not squarely" }[meeting(at, spec.pegs)]] : [];
  const f = shapeFacts(at, spec.pegs);
  const lines: Partial<Record<Says, string>> = {
    name: f.sides ? "Triangle" : cap(f.names[0]),
    sides: f.sides && cap(f.sides),
    angles: f.sides && `${cap(largest(f))}-angled`,
    corners: plural(f.corners.filter((c) => c === "right").length, "right angle"),
    parallel: `${plural(f.parallel.length, "pair")} of parallel sides`,
    symmetry: plural(f.symmetry.length, "line of symmetry", "lines of symmetry"),
    regular: f.regular ? "Regular" : "Irregular",
    area: `Area: ${area(at)} squares`,
    perimeter: `Perimeter: ${perimeter(at) ?? "?"}`,
  };
  return says.flatMap((x) => (lines[x] ? [cap(lines[x])] : []));
}

/** What is wrong with a board in a lesson. */
export function pegProblems(spec: PegProps & { start: PegWork; goals: PegGoal[] }, answer: PegWork): string[] {
  const out: string[] = [];
  for (const [name, w] of Object.entries({ start: spec.start, answer })) {
    if (!holds(w, spec)) out.push(`the ${name} can't stand on the board: sides cross, or a corner is flat`);
    if (new Set(w.at.map(String)).size < w.at.length) out.push(`the ${name} has two corners on one peg`);
  }
  if (answer.at.length !== spec.start.at.length) out.push("the answer has another number of corners than the start");
  for (const i of spec.fixed ?? []) if (String(answer.at[i]) !== String(spec.start.at[i])) out.push(`the answer moves corner ${i}, which is fixed`);
  if (spec.pegs === "triangles" && spec.says?.some((x) => x === "area" || x === "perimeter")) out.push("area and perimeter need square pegs");
  return out;
}

const PEG = s.tuple(s.int(0, COLS - 1), s.int(0, ROWS - 1));
export const PEG_WORK = s.obj({ at: s.arr(PEG, 3, 6) });
export const PEG_GOAL = s.obj({
  name: s.opt(s.str(SHAPE_NAMES)),
  sides: s.opt(s.str(SIDES)),
  largest: s.opt(s.str(["acute", "right", "obtuse"])),
  right: s.opt(s.int(0, 6)),
  pairs: s.opt(s.int(0, 3)),
  symmetry: s.opt(s.int(0, 6)),
  equal: s.opt(s.bool()),
  regular: s.opt(s.bool()),
  angle: s.opt(s.str(ANGLES)),
  degrees: s.opt(s.int(1, 359)),
  meet: s.opt(s.str(MEETINGS)),
  area: s.opt(s.num({ min: 0.5, max: 30 })),
  perimeter: s.opt(s.int(4, 40)),
  key: s.opt(s.text()),
});
export const PEG_PROPS = { figure: s.str(["shape", "angle", "lines"]), pegs: s.opt(s.str(["squares", "triangles"])), fixed: s.opt(s.arr(s.int(0, 5), 1, 5)), says: s.opt(s.arr(s.str(SAYS), 1, 4)) };
