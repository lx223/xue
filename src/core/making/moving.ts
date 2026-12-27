// Slide, turn and flip a shape or a picture on a grid. The work is the list of moves, so everything about it can be told
// from the start and the moves: where it is now, how far it has turned, and in how many steps.
import { type IconName, ICON_NAMES } from "../content/icon-names";
import { s } from "../schema";

export type Dot = [number, number]; // across, up
export const SLIDES = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] } as const;
/** `across` swaps left and right, over an upright line. `over` swaps top and bottom, over a flat line. */
export const MOVES = ["left", "right", "up", "down", "clockwise", "anticlockwise", "across", "over"] as const;
export type Move = (typeof MOVES)[number];
export const KINDS = ["slide", "turn", "flip"] as const;
export type Kind = (typeof KINDS)[number];
export const kindOf = (m: Move): Kind => (m in SLIDES ? "slide" : m.endsWith("clockwise") ? "turn" : "flip");

export interface MoveWork {
  moves: Move[];
}
export interface MoveGoal {
  /** The shape's corners end up here, in any order. For a picture: its box's corners, from the top left one, clockwise, as the picture sees it. */
  at?: Dot[];
  /** Quarter turns clockwise in all. Anticlockwise ones count below 0. */
  turned?: number;
  /** In no more steps than this. Sliding on and on is one step, and so is turning on the same way. */
  atMost?: number;
  key?: string;
}
export interface MoveProps {
  grid: { x: [number, number]; y: [number, number]; axes?: boolean };
  /** The corners of the shape; for a picture, its box: top left, top right, bottom right, bottom left. */
  shape: Dot[];
  picture?: IconName;
  can: Kind[];
  /** Turn round this point. Without it, the shape turns on the spot. */
  pin?: Dot;
  /** Flip over these lines. Without it, the shape flips on the spot. */
  mirror?: { x?: number; y?: number };
  /** Other shapes that lie there and can't be moved, such as a tile to push this one against. */
  beside?: Dot[][];
  /** Show the place to land on. */
  target?: boolean;
  /** Mark this corner, and say where it is. */
  track?: number;
  /** What stands above, to the right, below and to the left, for a turn that faces them. */
  around?: IconName[];
  /** Say translate, rotate and reflect. */
  formal?: boolean;
}

const box = (at: Dot[]) => {
  const [xs, ys] = [at.map((p) => p[0]), at.map((p) => p[1])];
  return { x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] } as const;
};

export function moved(at: Dot[], move: Move, spec: Pick<MoveProps, "pin" | "mirror">): Dot[] {
  if (move in SLIDES) {
    const [dx, dy] = SLIDES[move as keyof typeof SLIDES];
    return at.map(([x, y]) => [x + dx, y + dy]);
  }
  const b = box(at);
  const [cx, cy] = [(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2];
  const none = (v: number) => v + 0; // no -0
  if (move === "across") return at.map(([x, y]) => [none(2 * (spec.mirror?.x ?? cx) - x), y]);
  if (move === "over") return at.map(([x, y]) => [x, none(2 * (spec.mirror?.y ?? cy) - y)]);
  const [px, py] = spec.pin ?? [cx, cy];
  const way = move === "clockwise" ? 1 : -1;
  return at.map(([x, y]) => [none(px + way * (y - py)), none(py - way * (x - px))]);
}
export const inside = (at: Dot[], { grid }: Pick<MoveProps, "grid">) => at.every(([x, y]) => x >= grid.x[0] && x <= grid.x[1] && y >= grid.y[0] && y <= grid.y[1]);
export const placeOf = ({ moves }: MoveWork, spec: MoveProps) => moves.reduce((at, m) => moved(at, m, spec), spec.shape);
/** The moves with the slides in a row put together, and turning on the same way: `["right", "right", "up", "across"]` is a slide and a flip. */
export function steps({ moves }: MoveWork): Move[][] {
  const out: Move[][] = [];
  for (const m of moves) {
    const was = out.at(-1)?.[0];
    if (was && ((kindOf(m) === "slide" && kindOf(was) === "slide") || (kindOf(m) === "turn" && m === was))) out.at(-1)!.push(m);
    else out.push([m]);
  }
  return out;
}
/** Each step in words: "3 right, 2 down", "2 quarter turns clockwise", "flipped left to right". */
export function tell(work: MoveWork, formal = false): string[] {
  return steps(work).flatMap((step) => {
    if (kindOf(step[0]) === "turn") return [`${step.length > 1 ? `${step.length} quarter turns` : "quarter turn"} ${step[0]}`];
    if (kindOf(step[0]) === "flip") return [`${formal ? "reflected" : "flipped"} ${step[0] === "across" ? "left to right" : "top to bottom"}`];
    const [dx, dy] = step.reduce(([x, y], m) => [x + SLIDES[m as "left"][0], y + SLIDES[m as "left"][1]], [0, 0]);
    const parts = [dx && `${Math.abs(dx)} ${dx > 0 ? "right" : "left"}`, dy && `${Math.abs(dy)} ${dy > 0 ? "up" : "down"}`].filter(Boolean);
    return parts.length ? [parts.join(", ")] : [];
  });
}

export function moveIs(work: MoveWork, g: MoveGoal, spec: MoveProps): boolean {
  const now = placeOf(work, spec);
  const key = (at: Dot[]) => (spec.picture ? at : at.map(String).sort()).join(" ");
  if (g.at && key(now) !== key(g.at)) return false;
  if (g.turned !== undefined && work.moves.reduce((n, m) => n + (m === "clockwise" ? 1 : m === "anticlockwise" ? -1 : 0), 0) !== g.turned) return false;
  return g.atMost === undefined || steps(work).length <= g.atMost;
}

/** What is wrong with it in a lesson. */
export function moveProblems(spec: MoveProps & { start: MoveWork; goals: MoveGoal[] }, answer: MoveWork): string[] {
  const out: string[] = [];
  const { x, y } = box(spec.shape);
  if (spec.can.includes("turn") && !spec.pin && (x[1] - x[0] + y[1] - y[0]) % 2) out.push("to turn on the spot, the shape's width and height must both be odd or both be even");
  if (spec.picture && (spec.shape.length !== 4 || x[1] - x[0] !== y[1] - y[0])) out.push("a picture needs the 4 corners of a square box");
  if (spec.target && !spec.goals.some((g) => g.at)) out.push("`target` needs a goal with `at`");
  if (spec.beside?.some((b) => !inside(b, spec))) out.push("a shape in `beside` is off the grid");
  if (spec.track !== undefined && !spec.shape[spec.track]) out.push(`there is no corner ${spec.track}`);
  if (spec.around && spec.around.length !== 4) out.push("`around` needs four pictures: above, right, below, left");
  let at = spec.shape;
  if (!inside(at, spec)) out.push("the shape is off the grid");
  for (const [i, m] of answer.moves.entries()) {
    at = moved(at, m, spec);
    if (!spec.can.includes(kindOf(m))) out.push(`the answer uses "${m}", which isn't allowed`);
    if (spec.mirror && ((m === "across" && spec.mirror.x === undefined) || (m === "over" && spec.mirror.y === undefined))) out.push(`there is no mirror for "${m}"`);
    if (!inside(at, spec)) out.push(`the answer leaves the grid at move ${i + 1}`);
  }
  if (spec.start.moves.some((m, i) => answer.moves[i] !== m)) out.push("the answer doesn't go on from the start");
  return [...new Set(out)];
}

const AT = s.int(-20, 20);
const DOT = s.tuple(AT, AT);
export const MOVE_WORK = s.obj({ moves: s.arr(s.str(MOVES), 0, 60) });
export const MOVE_GOAL = s.obj({ at: s.opt(s.arr(DOT, 3, 9)), turned: s.opt(s.int(-8, 8)), atMost: s.opt(s.int(1, 9)), key: s.opt(s.text()) });
export const MOVE_PROPS = {
  grid: s.obj({ x: s.tuple(AT, AT), y: s.tuple(AT, AT), axes: s.opt(s.bool()) }),
  shape: s.arr(DOT, 3, 9),
  picture: s.opt(s.str(ICON_NAMES)),
  can: s.arr(s.str(KINDS), 1, 3),
  pin: s.opt(DOT),
  mirror: s.opt(s.obj({ x: s.opt(AT), y: s.opt(AT) })),
  beside: s.opt(s.arr(s.arr(DOT, 3, 9), 1, 4)),
  target: s.opt(s.bool()),
  track: s.opt(s.int(0, 8)),
  around: s.opt(s.arr(s.str(ICON_NAMES), 4, 4)),
  formal: s.opt(s.bool()),
};
