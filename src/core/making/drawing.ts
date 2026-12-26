// A drawing made of shapes. Each shape can be picked up again, and they lie in layers: a later one hides an earlier one.
import { s } from "../schema";

export const KINDS = ["circle", "square", "triangle", "rectangle"] as const;
export type ShapeKind = (typeof KINDS)[number];
export const PAINTS = ["red", "orange", "yellow", "green", "blue", "purple", "grey", "black", "white"] as const;
export type Paint = (typeof PAINTS)[number];

export interface DrawnShape {
  id: string;
  kind: ShapeKind;
  /** The middle of the shape, and how wide it is, on a page 100 across. */
  x: number;
  y: number;
  size: number;
  colour: Paint;
  /** Shapes with the same group move as one. */
  group?: string;
}
export interface DrawWork {
  /** From the back to the front. */
  shapes: DrawnShape[];
}

export const DRAW_TOOLS = ["move", "layer", "size", "colour", "copy", "add", "group", "delete"] as const;
export type DrawTool = (typeof DRAW_TOOLS)[number];
export const MOST_SHAPES = 14;

/** How tall a shape is for its width. */
export const tall = (kind: ShapeKind) => (kind === "rectangle" ? 0.55 : kind === "triangle" ? 0.87 : 1);

/** This shape, and any it is grouped with. */
export function withGroup(w: DrawWork, id: string): string[] {
  const group = w.shapes.find((x) => x.id === id)?.group;
  return group ? w.shapes.filter((x) => x.group === group).map((x) => x.id) : [id];
}
const edit = (w: DrawWork, ids: readonly string[], change: (x: DrawnShape) => Partial<DrawnShape>): DrawWork => ({ shapes: w.shapes.map((x) => (ids.includes(x.id) ? { ...x, ...change(x) } : x)) });

/** Move them all by the same amount, and stop them all when one gets to the edge of the page. */
export function moveShapes(w: DrawWork, ids: readonly string[], dx: number, dy: number): DrawWork {
  const held = w.shapes.filter((x) => ids.includes(x.id));
  if (!held.length) return w;
  const stop = (by: number, at: number[]) => Math.max(-Math.min(...at), Math.min(100 - Math.max(...at), by));
  const [mx, my] = [stop(dx, held.map((h) => h.x)), stop(dy, held.map((h) => h.y))];
  return edit(w, ids, ({ x, y }) => ({ x: x + mx, y: y + my }));
}
export const toFront = (w: DrawWork, ids: readonly string[]): DrawWork => ({ shapes: [...w.shapes.filter((x) => !ids.includes(x.id)), ...w.shapes.filter((x) => ids.includes(x.id))] });
export const toBack = (w: DrawWork, ids: readonly string[]): DrawWork => ({ shapes: [...w.shapes.filter((x) => ids.includes(x.id)), ...w.shapes.filter((x) => !ids.includes(x.id))] });
export const resize = (w: DrawWork, ids: readonly string[], by: number): DrawWork => edit(w, ids, ({ size }) => ({ size: Math.max(6, Math.min(90, size + by)) }));
export const paint = (w: DrawWork, ids: readonly string[], colour: Paint): DrawWork => edit(w, ids, () => ({ colour }));
export const drop = (w: DrawWork, ids: readonly string[]): DrawWork => ({ shapes: w.shapes.filter((x) => !ids.includes(x.id)) });

const newId = (w: DrawWork, kind: ShapeKind) => {
  let n = 1;
  while (w.shapes.some((x) => x.id === `${kind} ${n}`)) n++;
  return `${kind} ${n}`;
};
export const addShape = (w: DrawWork, kind: ShapeKind): DrawWork => (w.shapes.length < MOST_SHAPES ? { shapes: [...w.shapes, { id: newId(w, kind), kind, x: 50, y: 50, size: 20, colour: "red" }] } : w);
/** A copy of one shape, a little to the side and in front of everything. */
export function copyShape(w: DrawWork, id: string): DrawWork {
  const from = w.shapes.find((x) => x.id === id);
  if (!from || w.shapes.length >= MOST_SHAPES) return w;
  const { group: _, ...rest } = from;
  return { shapes: [...w.shapes, { ...rest, id: newId(w, from.kind), x: from.x > 80 ? from.x - 12 : from.x + 12 }] };
}
export const groupUp = (w: DrawWork, ids: readonly string[]): DrawWork => edit(w, ids, () => ({ group: `group of ${ids[0]}` }));

/**
 * One thing the drawing must have. `over`: the first shape is in front of the second. `on`: the middle of the first is on
 * the second. `colours`: these shapes have these colours. `has`: at least this many shapes of a kind (and colour).
 * `right`: this shape's middle is at least this far across. `above`: the first is higher up than the second. `level`: these are at the same height.
 * `same`: these are the same size. `grouped`: these are in one group. `kept`: these are placed as they were at the start,
 * compared with each other.
 */
export interface DrawGoal {
  over?: string[];
  on?: string[];
  colours?: Record<string, Paint>;
  has?: { kind: ShapeKind; colour?: Paint; count: number };
  right?: { shape: string; at: number };
  above?: string[];
  level?: string[];
  same?: string[];
  grouped?: string[];
  kept?: string[];
  key?: string;
}

const ids = (n: number) => s.opt(s.arr(s.text(), n));
const colour = s.str(PAINTS);
const at = s.num({ min: 0, max: 100 });
export const DRAW_WORK = s.obj({ shapes: s.arr(s.obj({ id: s.text(), kind: s.str(KINDS), x: at, y: at, size: s.num({ min: 6, max: 90 }), colour, group: s.opt(s.text()) }), 0, MOST_SHAPES) });
export const DRAW_GOAL = s.obj({
  over: ids(2),
  on: ids(2),
  colours: s.opt(s.record(colour)),
  has: s.opt(s.obj({ kind: s.str(KINDS), colour: s.opt(colour), count: s.int(1, MOST_SHAPES) })),
  right: s.opt(s.obj({ shape: s.text(), at })),
  above: ids(2),
  level: ids(2),
  same: ids(2),
  grouped: ids(2),
  kept: ids(2),
  key: s.opt(s.text()),
});

export function drawingIs(w: DrawWork, g: DrawGoal, { start }: { start: DrawWork }): boolean {
  const named = (list: readonly string[], from = w) => list.map((id) => from.shapes.find((x) => x.id === id));
  /** These shapes, if they are all there and pass the test. */
  const all = (list: readonly string[] | undefined, test: (...x: DrawnShape[]) => boolean) => {
    if (!list) return true;
    const found = named(list);
    return found.every((x) => x !== undefined) && test(...found);
  };
  const place = (x: DrawnShape) => w.shapes.indexOf(x);
  if (!all(g.over, (a, b) => place(a) > place(b))) return false;
  if (!all(g.on, (a, b) => Math.abs(a.x - b.x) <= b.size / 2 && Math.abs(a.y - b.y) <= (b.size * tall(b.kind)) / 2)) return false;
  if (!all(g.above, (a, b) => a.y < b.y)) return false;
  if (!all(g.level, (a, ...rest) => rest.every((b) => Math.abs(a.y - b.y) <= 4))) return false;
  if (!all(g.same, (a, ...rest) => rest.every((b) => a.size === b.size))) return false;
  if (!all(g.grouped, (a, ...rest) => !!a.group && rest.every((b) => a.group === b.group))) return false;
  if (!all(Object.keys(g.colours ?? {}), (...x) => x.every((y) => y.colour === g.colours![y.id]))) return false;
  if (g.right && !all([g.right.shape], (a) => a.x >= g.right!.at)) return false;
  if (g.has && w.shapes.filter((x) => x.kind === g.has!.kind && (!g.has!.colour || x.colour === g.has!.colour)).length < g.has.count) return false;
  if (!g.kept) return true;
  const before = named(g.kept, start);
  return all(g.kept, (a, ...rest) => rest.every((b, i) => Math.abs(b.x - a.x - (before[i + 1]!.x - before[0]!.x)) < 1 && Math.abs(b.y - a.y - (before[i + 1]!.y - before[0]!.y)) < 1));
}
