// Nets: flat shapes joined at their edges, that fold up into a solid. Each face is hinged to the one before it, back to the
// face that stays on the table.
import { type V3, turnRound } from "./geometry";

export const NET_NAMES = ["cube", "cuboid", "square-pyramid", "triangular-pyramid", "triangular-prism", "cylinder"] as const;
export type NetName = (typeof NET_NAMES)[number];

type P2 = [number, number]; // across, and towards you

export interface NetFace {
  corners: P2[];
  /** The face it is joined to, and where. None for the face that stays on the table. */
  parent?: number;
  hinge?: [P2, P2];
  /** How far it turns to close the solid, in radians. */
  turn: number;
  /** Faces of a cube net: its place in the grid, and its letter if it has one. */
  cell?: Cell;
  letter?: string;
  /** Part of a curved face: don't draw the lines between the pieces. */
  curved?: boolean;
}
export interface Cell {
  row: number;
  col: number;
}

/** The faces `fold` of the way from flat (0) to closed (1). */
export function foldNet(net: NetFace[], fold: number): V3[][] {
  const flat = ([x, z]: P2): V3 => [x, 0, z];
  return net.map((face) =>
    face.corners.map((c) => {
      let p = flat(c);
      // Its own hinge first, then the hinge of the face it hangs from, and so on.
      for (let f: NetFace | undefined = face; f?.hinge; f = net[f.parent!]) p = turnRound(p, flat(f.hinge[0]), flat(f.hinge[1]), f.turn * fold);
      return p;
    }),
  );
}

// ---- nets of a cube, on a grid ----

/** Any character but "." and " " is a square: a letter is written on it. */
export const cellsOf = (rows: string[]): (Cell & { letter?: string })[] =>
  rows.flatMap((line, row) => [...line].flatMap((ch, col) => (ch === "." || ch === " " ? [] : [{ row, col, ...(/[A-Z]/.test(ch) ? { letter: ch } : {}) }])));

const same = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col;

/** The four places next to a square, and the edge they share: corners in units of a square, across then down. */
const SIDES: { row: number; col: number; edge: [P2, P2] }[] = [
  { row: 0, col: 1, edge: [[1, 0], [1, 1]] },
  { row: 0, col: -1, edge: [[0, 1], [0, 0]] },
  { row: 1, col: 0, edge: [[1, 1], [0, 1]] },
  { row: -1, col: 0, edge: [[0, 0], [1, 0]] },
];

/** The squares joined to the middle one, as a net. Squares that aren't joined to it are left out. */
export function gridNet(rows: string[]): NetFace[] {
  const cells = cellsOf(rows);
  if (!cells.length) return [];
  // The square with the most neighbours stays on the table: on a cross, that is the middle.
  const neighbours = (c: Cell) => cells.filter((d) => Math.abs(c.row - d.row) + Math.abs(c.col - d.col) === 1).length;
  const base = cells.reduce((best, c) => (neighbours(c) > neighbours(best) ? c : best));
  const at = (c: Cell, [x, z]: P2): P2 => [c.col - base.col - 0.5 + x, c.row - base.row - 0.5 + z];
  const face = (c: Cell & { letter?: string }): NetFace => ({ corners: ([[0, 0], [0, 1], [1, 1], [1, 0]] as P2[]).map((p) => at(c, p)), turn: 0, cell: { row: c.row, col: c.col }, letter: c.letter });
  const net = [face(base)];
  for (let i = 0; i < net.length; i++) {
    const from = net[i].cell!;
    for (const side of SIDES) {
      const next = cells.find((c) => c.row === from.row + side.row && c.col === from.col + side.col);
      if (!next || net.some((f) => same(f.cell!, next))) continue;
      net.push({ ...face(next), parent: i, hinge: [at(from, side.edge[0]), at(from, side.edge[1])], turn: Math.PI / 2 });
    }
  }
  return net;
}

const centre = (ps: V3[]) => ps.reduce((s, p) => s.map((x, i) => x + p[i] / ps.length) as V3, [0, 0, 0] as V3);
const placeOf = (ps: V3[]) => centre(ps).map((x) => Math.round(x * 100) + 0).join();

/** The squares that land on top of another one when the net is folded. */
export function overlaps(net: NetFace[]): Set<number> {
  const places = foldNet(net, 1).map(placeOf);
  return new Set(places.flatMap((p, i) => (places.indexOf(p) === i && places.lastIndexOf(p) === i ? [] : [i])));
}

/** What happens when these squares are folded up. */
export const FOLDS = ["cube", "too few", "too many", "apart", "overlap"] as const;
export type Folds = (typeof FOLDS)[number];
export function foldsInto(rows: string[]): Folds {
  const n = cellsOf(rows).length;
  const net = gridNet(rows);
  if (net.length < n) return "apart";
  if (n !== 6) return n < 6 ? "too few" : "too many";
  return overlaps(net).size ? "overlap" : "cube";
}

/** The letter opposite this one on the folded cube. */
export function oppositeLetter(rows: string[], letter: string): string | undefined {
  const net = gridNet(rows);
  const middles = foldNet(net, 1).map(centre);
  const from = middles[net.findIndex((f) => f.letter === letter)];
  // The middles of opposite faces are 1 apart. Faces next to each other are closer.
  return from && net.find((_, i) => Math.abs(Math.hypot(...middles[i].map((x, k) => x - from[k])) - 1) < 1e-6)?.letter;
}

// ---- nets of other solids ----

const rect = (x: number, z: number, w: number, d: number): P2[] => [[x, z], [x, z + d], [x + w, z + d], [x + w, z]];

function cuboid(w: number, d: number, h: number): NetFace[] {
  const q = Math.PI / 2;
  const [x, z] = [-w / 2, -d / 2];
  return [
    { corners: rect(x, z, w, d), turn: 0 },
    { corners: rect(x + w, z, h, d), parent: 0, hinge: [[x + w, z], [x + w, z + d]], turn: q },
    { corners: rect(x - h, z, h, d), parent: 0, hinge: [[x, z + d], [x, z]], turn: q },
    { corners: rect(x, z + d, w, h), parent: 0, hinge: [[x + w, z + d], [x, z + d]], turn: q },
    { corners: rect(x, z - h, w, h), parent: 0, hinge: [[x, z], [x + w, z]], turn: q },
    { corners: rect(x, z - h - d, w, d), parent: 4, hinge: [[x, z - h], [x + w, z - h]], turn: q },
  ];
}

/** A triangle on each edge of the base. `height` is how tall the pyramid stands. */
function pyramid(base: P2[], height: number): NetFace[] {
  const sides = base.map((a, i): NetFace => {
    const b = base[(i + 1) % base.length];
    const mid: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const inner = Math.hypot(...mid); // the base is centred on 0, 0
    const slant = Math.hypot(inner, height);
    const tip: P2 = [mid[0] * (1 + slant / inner), mid[1] * (1 + slant / inner)];
    return { corners: [a, tip, b], parent: 0, hinge: [b, a], turn: Math.PI - Math.atan2(height, inner) };
  });
  return [{ corners: base, turn: 0 }, ...sides];
}
/** Corners in the order that makes a face look up. */
const polygon = (n: number, r: number, from: number): P2[] => Array.from({ length: n }, (_, i) => [r * Math.sin(from + (2 * Math.PI * i) / n), r * Math.cos(from + (2 * Math.PI * i) / n)]);

/** Strips that wrap round, and an end each side of the first strip. */
function wrap(n: number, side: number, length: number, curved: boolean): NetFace[] {
  const strip = (k: number): P2[] => rect(-side / 2 + k * side, -length / 2, side, length);
  const turn = (2 * Math.PI) / n;
  const net: NetFace[] = [{ corners: strip(0), turn: 0, curved }];
  const [right, left] = [Math.floor(n / 2), Math.ceil(n / 2) - 1];
  for (let k = 1; k <= right; k++) net.push({ corners: strip(k), parent: k === 1 ? 0 : net.length - 1, hinge: [[(k - 0.5) * side, -length / 2], [(k - 0.5) * side, length / 2]], turn, curved });
  for (let k = 1; k <= left; k++) net.push({ corners: strip(-k), parent: k === 1 ? 0 : net.length - 1, hinge: [[-(k - 0.5) * side, length / 2], [-(k - 0.5) * side, -length / 2]], turn, curved });
  const r = side / 2 / Math.sin(Math.PI / n);
  const inner = r * Math.cos(Math.PI / n);
  const end = (z: number) => polygon(n, r, z > 0 ? Math.PI / n + Math.PI : Math.PI / n).map(([x, y]): P2 => [x, y + z * (length / 2 + inner)]);
  net.push({ corners: end(1), parent: 0, hinge: [[side / 2, length / 2], [-side / 2, length / 2]], turn: Math.PI / 2 });
  net.push({ corners: end(-1), parent: 0, hinge: [[-side / 2, -length / 2], [side / 2, -length / 2]], turn: Math.PI / 2 });
  return net;
}

const MAKE: Record<NetName, () => NetFace[]> = {
  cube: () => gridNet([".#..", "####", ".#.."]),
  cuboid: () => cuboid(2, 1.3, 0.9),
  "square-pyramid": () => pyramid(polygon(4, 1, Math.PI / 4), 1.25),
  "triangular-pyramid": () => pyramid(polygon(3, 1, 0), Math.SQRT2),
  "triangular-prism": () => wrap(3, 1.2, 2, false),
  cylinder: () => wrap(24, (2 * Math.PI * 0.55) / 24, 1.5, true),
};
const made = new Map<NetName, NetFace[]>();
export function netFor(name: NetName): NetFace[] {
  const n = made.get(name) ?? MAKE[name]();
  made.set(name, n);
  return n;
}
