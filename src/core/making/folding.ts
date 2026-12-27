// Fold it or cut it: a piece of paper, a cake or a picture, and a line that can be moved and turned. Folding along the line shows
// whether the two halves match. Cutting along it makes parts, and shows whether they are equal.
import { s } from "../schema";

export type Dot = [number, number]; // across, down, in a box of 100 by 100
interface Layer {
  at: Dot[];
  fill: string;
}
export interface Paper {
  name: string;
  /** The first one is the outline. The others are painted on it, and have to match too. */
  layers: Layer[];
}
const dots = (t: string): Dot[] => t.split(" ").map((p) => p.split(",").map(Number) as Dot);
const ring = (cx: number, cy: number, rx: number, ry = rx, n = 48): Dot[] => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)]);
/** Draw one side, from the top to the bottom, and get the other from it. */
const both = (t: string): Dot[] => {
  const right = dots(t);
  return [...right, ...[...right].reverse().map(([x, y]): Dot => [100 - x, y])];
};
const paper = (name: string, at: Dot[], fill: string, ...more: [Dot[], string][]): Paper => ({ name, layers: [{ at, fill }, ...more.map(([d, f]) => ({ at: d, fill: f }))] });
const RECT = dots("10,25 90,25 90,75 10,75");
const SQUARE = dots("10,10 90,10 90,90 10,90");
const HEART = Array.from({ length: 60 }, (_, i): Dot => {
  const a = (2 * Math.PI * i) / 60;
  return [50 + 41 * Math.sin(a) ** 3, 45 - 2.55 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
});
const HOUSE = both("50,8 88,42 80,42 80,92");

export const PAPERS = {
  rectangle: paper("rectangle", RECT, "#fde68a"),
  square: paper("square", SQUARE, "#bfdbfe"),
  circle: paper("circle", ring(50, 50, 40), "#bbf7d0"),
  triangle: paper("triangle", dots("50,12 92,84 8,84"), "#fbcfe8"),
  "slanted shape": paper("slanted shape", dots("34,25 96,25 66,75 4,75"), "#ddd6fe"),
  cake: paper("cake", RECT, "#b45309", [dots("15,30 85,30 85,70 15,70"), "#fbcfe8"]),
  sandwich: paper("sandwich", SQUARE, "#fcd9a0", [dots("16,16 84,16 84,84 16,84"), "#fef3c7"]),
  pizza: paper("pizza", ring(50, 50, 40), "#d6893b", [ring(50, 50, 34), "#fcd34d"]),
  heart: paper("heart", HEART, "#fca5a5"),
  butterfly: paper(
    "butterfly",
    both("50,18 54,22 54,38 68,16 84,10 95,20 93,38 80,48 60,52 76,56 86,68 82,82 70,86 58,76 53,62 53,80 50,86"),
    "#93c5fd",
    [ring(74, 30, 9), "#fde047"],
    [ring(26, 30, 9), "#fde047"],
    [ring(71, 70, 6), "#fb923c"],
    [ring(29, 70, 6), "#fb923c"],
  ),
  tree: paper("tree", both("50,6 72,34 62,34 82,58 70,58 92,82 57,82 57,95"), "#4ade80", [dots("43,82 57,82 57,95 43,95"), "#a16207"]),
  house: paper("house", HOUSE, "#fdba74", [dots("42,64 58,64 58,92 42,92"), "#92400e"], [dots("26,48 38,48 38,60 26,60"), "#7dd3fc"], [dots("62,48 74,48 74,60 62,60"), "#7dd3fc"]),
  "house with one window": paper("house with one window", HOUSE, "#fdba74", [dots("42,64 58,64 58,92 42,92"), "#92400e"], [dots("62,48 74,48 74,60 62,60"), "#7dd3fc"]),
  flag: paper("flag", dots("22,6 30,6 30,12 88,30 30,48 30,94 22,94"), "#f87171"),
  cup: paper("cup", dots("14,18 68,18 68,28 84,28 92,36 92,54 84,62 66,62 62,82 20,82"), "#a5f3fc", [dots("70,36 81,36 84,40 84,50 81,54 69,54"), "#ffffff"]),
  arrow: paper("arrow", dots("8,38 56,38 56,18 94,50 56,82 56,62 8,62"), "#c4b5fd"),
  leaf: paper("leaf", both("50,6 64,20 74,38 74,56 64,72 53,80 53,95"), "#86efac"),
  mitten: paper("mitten", dots("30,20 40,8 54,8 64,20 66,46 78,36 88,40 86,50 68,68 66,92 30,92"), "#fda4af"),
} satisfies Record<string, Paper>;
export type PaperName = keyof typeof PAPERS;
export const PAPER_NAMES = Object.keys(PAPERS) as PaperName[];

/** `turn`: 0 is upright, and each turn is an eighth of a full one, the way a clock goes. `at`: steps away from the middle. */
export interface Line {
  turn: number;
  at: number;
}
export const STEP = 10;
export const FURTHEST = 3;
/** The way the line moves when `at` goes up: to the right, or down if it is flat. */
export const across = ({ turn }: Line): Dot => {
  const a = (turn * Math.PI) / 4;
  return turn === 3 ? [-Math.cos(a), -Math.sin(a)] : [Math.cos(a), Math.sin(a)];
};
/** How far a point is from the line, on the side that it moves to. */
const beyond = (line: Line, [x, y]: Dot) => {
  const [nx, ny] = across(line);
  return (x - 50) * nx + (y - 50) * ny - line.at * STEP;
};
export function mirror(line: Line, p: Dot): Dot {
  const [nx, ny] = across(line);
  const d = 2 * beyond(line, p);
  return [p[0] - d * nx, p[1] - d * ny];
}
export const sameLine = (a: Line, b: Line) => a.turn === b.turn && a.at === b.at;

function inside(at: Dot[], [x, y]: Dot): boolean {
  let odd = false;
  for (let i = 0, j = at.length - 1; i < at.length; j = i++) {
    const [[ax, ay], [bx, by]] = [at[i], at[j]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}
/** Whether one half lands exactly on the other. */
export function matches(name: PaperName, line: Line): boolean {
  const { layers } = PAPERS[name];
  return [...new Set(layers.map((l) => l.fill))].every((fill) => {
    // things of the same colour can be each other's partner, such as two windows
    const same = layers.filter((l) => l.fill === fill);
    const inOne = (p: Dot) => same.some((l) => inside(l.at, p));
    let all = 0;
    let off = 0;
    for (let x = 1.3; x < 100; x += 2)
      for (let y = 1.1; y < 100; y += 2) {
        const here = inOne([x, y]);
        if (here) all++;
        if (here && !inOne(mirror(line, [x, y]))) off++;
      }
    return off < all * 0.04;
  });
}

/** The part of a shape on one side of the line. */
export function half(at: Dot[], line: Line, side: 1 | -1): Dot[] {
  const out: Dot[] = [];
  at.forEach((p, i) => {
    const q = at[(i + 1) % at.length];
    const [a, b] = [side * beyond(line, p), side * beyond(line, q)];
    if (a >= -1e-9) out.push(p);
    if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
  });
  return out;
}
export const area = (at: Dot[]) =>
  Math.abs(
    at.reduce((sum, [x, y], i) => {
      const [nx, ny] = at[(i + 1) % at.length];
      return sum + x * ny - nx * y;
    }, 0) / 2,
  );
export function parts(name: PaperName, cuts: Line[]): Dot[][] {
  let out = [PAPERS[name].layers[0].at];
  for (const cut of cuts) out = out.flatMap((p) => ([-1, 1] as const).map((side) => half(p, cut, side))).filter((p) => p.length > 2 && area(p) > 1);
  return out;
}
export function equal(pieces: Dot[][]): boolean {
  const sizes = pieces.map(area);
  return Math.max(...sizes) - Math.min(...sizes) < 0.03 * Math.max(...sizes);
}

export interface FoldProps {
  paper: PaperName;
  by: "fold" | "cut";
  /** The line can't be turned. */
  still?: boolean;
  /** Parts can be tapped to colour them. */
  colour?: boolean;
}
export interface FoldWork {
  line: Line;
  /** Everywhere it was folded, in order. */
  folds?: Line[];
  cuts?: Line[];
  /** The parts that are coloured. */
  on?: number[];
}
export interface FoldGoal {
  /** This many different lines where the halves match were found. */
  found?: number;
  /** It was folded in this many different places. */
  tried?: number;
  /** It is folded now, and the halves don't match. */
  wonky?: boolean;
  /** It is in this many parts. */
  parts?: number;
  /** The parts are all equal, or are not. */
  equal?: boolean;
  /** This many parts are coloured. */
  on?: number;
  key?: string;
}
export const different = (lines: Line[] = []) => lines.filter((a, i) => lines.findIndex((b) => sameLine(a, b)) === i);
export const foundIn = ({ paper }: Pick<FoldProps, "paper">, { folds }: FoldWork) => different(folds).filter((l) => matches(paper, l));
export function foldIs(work: FoldWork, g: FoldGoal, spec: FoldProps): boolean {
  if (g.found && foundIn(spec, work).length < g.found) return false;
  if (g.tried && different(work.folds).length < g.tried) return false;
  if (g.wonky) {
    const last = work.folds?.at(-1);
    if (!last || !sameLine(last, work.line) || matches(spec.paper, last)) return false;
  }
  const pieces = parts(spec.paper, work.cuts ?? []);
  if (g.parts && pieces.length !== g.parts) return false;
  if (g.equal !== undefined && (pieces.length < 2 || equal(pieces) !== g.equal)) return false;
  return !g.on || (work.on ?? []).length === g.on;
}
export function foldProblems(spec: FoldProps & { start: FoldWork; goals: FoldGoal[] }, answer: FoldWork): string[] {
  const out: string[] = [];
  const { paper: name, by, still, colour, start, goals } = spec;
  const outlineOf = PAPERS[name].layers[0].at;
  if (by === "cut" && !["rectangle", "square", "circle", "triangle", "slanted shape", "cake", "sandwich", "pizza"].includes(name)) out.push(`the ${name} can only be folded`);
  if (still && [...(answer.folds ?? []), ...(answer.cuts ?? [])].some((l) => l.turn !== start.line.turn)) out.push("the answer turns the line, but it can't be turned");
  if (goals.some((g) => (by === "cut" ? g.found || g.tried || g.wonky : g.parts || g.equal !== undefined || g.on))) out.push(`a goal can't be reached by ${by === "cut" ? "cutting" : "folding"}`);
  if (goals.some((g) => g.on) && !colour) out.push("a goal has coloured parts, so it needs `colour`");
  for (const l of [...(answer.folds ?? []), ...(answer.cuts ?? []), ...(start.cuts ?? [])]) if (half(outlineOf, l, 1).length < 3 || half(outlineOf, l, -1).length < 3) out.push(`a line misses the ${name}`);
  if ((answer.on ?? []).some((i) => i >= parts(name, answer.cuts ?? []).length)) out.push("the answer colours a part that isn't there");
  return out;
}

const LINE = s.obj({ turn: s.int(0, 3), at: s.int(-FURTHEST, FURTHEST) });
export const FOLD_WORK = s.obj({ line: LINE, folds: s.opt(s.arr(LINE, 0, 30)), cuts: s.opt(s.arr(LINE, 0, 3)), on: s.opt(s.arr(s.int(0, 7), 0, 8)) });
export const FOLD_GOAL = s.obj({
  found: s.opt(s.int(1, 4)),
  tried: s.opt(s.int(1, 6)),
  wonky: s.opt(s.bool()),
  parts: s.opt(s.int(2, 8)),
  equal: s.opt(s.bool()),
  on: s.opt(s.int(1, 8)),
  key: s.opt(s.text()),
});
export const FOLD_PROPS = { paper: s.str(PAPER_NAMES), by: s.str(["fold", "cut"]), still: s.opt(s.bool()), colour: s.opt(s.bool()) };
