// A balance scale. The child loads the pans with things, cubes or number weights and watches which side goes down, or solves
// an equation on it: take the same off both sides and it stays level. A letter is a box whose weight nobody can see.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

export const SIDES = ["left", "right"] as const;
export type Side = (typeof SIDES)[number];
/** How many there are of each thing, by id. When solving there can be fewer than none: a balloon that pulls up. */
export type Pan = Record<string, number>;
export interface BalanceWork {
  left: Pan;
  right: Pan;
}
export interface Thing {
  id: string;
  weighs: number;
  /** What it looks like: a picture, a cube, or a box with a letter on it. Otherwise it is a weight with its number on it. */
  picture?: IconName;
  cube?: boolean;
  letter?: string;
  /** The shelf never runs out of it. */
  many?: boolean;
}
export const MOVES = ["take", "add", "share", "times"] as const;
export type Move = (typeof MOVES)[number];
export const SIGNS = ["<", ">", "="] as const;
export interface BalanceGoal {
  /** Level, with something on both sides. */
  level?: boolean;
  /** This side goes down. */
  down?: Side;
  /** The sign between the two sides, with something on both. */
  sign?: (typeof SIGNS)[number];
  /** These two are on different sides, and nothing else is on. */
  apart?: [string, string];
  /** What the scale says, such as "3n + 2 = 14". The other way round is fine too. */
  reads?: string[];
  /** The letter is alone on one side, with only a number on the other, and it is level. */
  alone?: boolean;
  /** At most so many things from the shelf. */
  most?: number;
  key?: string;
}
export interface BalanceProps {
  things: Thing[];
  /** What can be put on and taken off again. */
  shelf?: string[];
  /** Nothing can be put on this side. */
  fixed?: Side;
  /** Show what the scale says in signs: 8 + 7 > 9 + 2. */
  sentence?: boolean;
  /** Solve an equation: what can be done to a side, or to both. */
  solve?: Move[];
  /** The letter can be added and taken off too. */
  letters?: boolean;
  /** The letter starts shared into so many equal parts: n ÷ 6. */
  cut?: number;
}
export const MANY = 12; // of one thing on one side

const count = (pan: Pan, id: string) => pan[id] ?? 0;
const weighs = (spec: BalanceProps, t: Thing) => (t.letter && spec.cut ? t.weighs / spec.cut : t.weighs);
const heavy = (spec: BalanceProps, pan: Pan) => spec.things.reduce((sum, t) => sum + count(pan, t.id) * weighs(spec, t), 0);
/** Above 0 when the left side goes down, below 0 when the right side does. */
export function tips(spec: BalanceProps, work: BalanceWork): number {
  const by = heavy(spec, work.left) - heavy(spec, work.right);
  return Math.abs(by) < 1e-6 ? 0 : by;
}
const on = (pan: Pan) => Object.values(pan).some(Boolean);
const loose = (spec: BalanceProps, t: Thing) => !!t.many && !!spec.shelf?.includes(t.id);

/** One side in signs, such as "9 + 6" or "3n − 2". `?` stands for number weights that can still be put on. */
export function sideSays(spec: BalanceProps, side: Side, work: BalanceWork): string {
  const pan = work[side];
  const parts: string[] = [];
  const add = (n: number, text: string) => n && parts.push(n < 0 ? (parts.length ? `− ${text}` : `−${text}`) : parts.length ? `+ ${text}` : text);
  const letter = (t: Thing) => {
    const n = count(pan, t.id);
    const whole = n / (spec.cut ?? 1);
    if (!Number.isInteger(whole)) return void parts.push(`${n === 1 ? "" : n}${t.letter} ÷ ${spec.cut}`);
    add(whole, `${Math.abs(whole) === 1 ? "" : Math.abs(whole)}${t.letter}`);
  };
  const letters = spec.things.filter((t) => t.letter);
  const numbers = spec.things.filter((t) => !t.letter && !t.picture);
  for (const t of letters) if (count(pan, t.id) > 0) letter(t);
  if (spec.solve) for (const t of numbers) add(count(pan, t.id) * t.weighs, String(Math.abs(count(pan, t.id) * t.weighs)));
  else {
    const tens = (t: Thing) => loose(spec, t) && /^10*$/.test(String(t.weighs)); // ones, tens, hundreds: added up to one number
    for (const t of numbers) if (!tens(t) && count(pan, t.id)) add(1, count(pan, t.id) > 1 ? `${t.weighs} × ${count(pan, t.id)}` : String(t.weighs));
    const put = numbers.filter((t) => loose(spec, t));
    const sum = put.filter(tens).reduce((x, t) => x + count(pan, t.id) * t.weighs, 0);
    if (sum) add(1, String(sum));
    else if (put.length && spec.fixed && spec.fixed !== side && numbers.some((t) => !spec.shelf!.includes(t.id) && count(pan, t.id)) && !put.some((t) => count(pan, t.id))) add(1, "?");
  }
  for (const t of letters) if (count(pan, t.id) < 0) letter(t);
  return parts.join(" ") || (spec.solve ? "0" : "?");
}
export const signOf = (spec: BalanceProps, work: BalanceWork) => (tips(spec, work) > 0 ? ">" : tips(spec, work) < 0 ? "<" : "=");

/** Put one of a thing on a side. What there is only one of moves over from the other side. */
export function putOn(spec: BalanceProps, work: BalanceWork, id: string, side: Side): BalanceWork {
  const t = spec.things.find((x) => x.id === id)!;
  if (spec.fixed === side || (t.many && count(work[side], id) >= MANY)) return work;
  const next = { left: { ...work.left }, right: { ...work.right } };
  if (!t.many) for (const x of SIDES) delete next[x][id];
  next[side][id] = count(next[side], id) + 1;
  return next;
}
export function takeOff(work: BalanceWork, id: string, side: Side): BalanceWork {
  const { [id]: n, ...rest } = work[side];
  return { ...work, [side]: n > 1 ? { ...rest, [id]: n - 1 } : rest };
}

/** Do the same thing to these sides. Nothing comes back when a side can't be shared equally, or gets too full to draw. */
export function act(spec: BalanceProps, work: BalanceWork, move: Move, by: number | "letter", sides: readonly Side[]): BalanceWork | undefined {
  const one = spec.things.find((t) => (by === "letter" ? t.letter : !t.letter))!;
  const next = { ...work };
  for (const side of sides) {
    const pan: Pan = { ...work[side] };
    if (move === "take" || move === "add") pan[one.id] = count(pan, one.id) + (move === "add" ? 1 : -1) * (by === "letter" ? (spec.cut ?? 1) : by);
    else for (const id of Object.keys(pan)) pan[id] = move === "times" ? pan[id] * (by as number) : pan[id] / (by as number);
    for (const t of spec.things) {
      const n = count(pan, t.id);
      if (!Number.isInteger(n) || Math.abs(n) > (t.letter ? MANY : 9999)) return undefined;
      if (!n) delete pan[t.id];
    }
    next[side] = pan;
  }
  return next;
}

export function balanceIs(work: BalanceWork, g: BalanceGoal, spec: BalanceProps): boolean {
  const both = on(work.left) && on(work.right);
  const by = tips(spec, work);
  if (g.level && (by || !both)) return false;
  if (g.down && (g.down === "left" ? by <= 0 : by >= 0)) return false;
  if (g.sign && (!both || signOf(spec, work) !== g.sign)) return false;
  if (g.apart) {
    const [a, b] = g.apart;
    const only = (pan: Pan, id: string) => count(pan, id) > 0 && Object.keys(pan).filter((x) => pan[x]).length === 1;
    if (!(only(work.left, a) && only(work.right, b)) && !(only(work.left, b) && only(work.right, a))) return false;
  }
  if (g.reads) {
    const [l, r] = SIDES.map((x) => sideSays(spec, x, work));
    if (by || !g.reads.some((t) => t === `${l} = ${r}` || t === `${r} = ${l}`)) return false;
  }
  if (g.alone) {
    const box = spec.things.find((t) => t.letter)!.id;
    const alone = (a: Pan, b: Pan) => a[box] === (spec.cut ?? 1) && Object.keys(a).every((x) => x === box || !a[x]) && !b[box];
    if (by || !(alone(work.left, work.right) || alone(work.right, work.left))) return false;
  }
  return !g.most || SIDES.flatMap((x) => (spec.shelf ?? []).map((id) => count(work[x], id))).reduce((a, b) => a + b, 0) <= g.most;
}

/** What is wrong with a balance in a lesson. */
export function balanceProblems(spec: BalanceProps & { start: BalanceWork; goals: BalanceGoal[] }, answer: BalanceWork): string[] {
  const out: string[] = [];
  const known = new Map(spec.things.map((t) => [t.id, t]));
  const can = new Set(spec.shelf);
  if (known.size !== spec.things.length) out.push("two things have the same id");
  if (!spec.shelf === !spec.solve) out.push("give either a `shelf` or `solve`");
  for (const id of can) if (!known.has(id)) out.push(`the shelf has "${id}", which isn't one of the things`);
  if ((spec.letters || spec.cut) && !spec.solve) out.push("`letters` and `cut` are for solving");
  if (spec.solve && (spec.things.length !== 2 || spec.things.filter((t) => t.letter).length !== 1 || !spec.things.some((t) => !t.letter && t.weighs === 1))) out.push("to solve, the things are one letter and a weight of 1");
  if (spec.sentence && spec.things.some((t) => t.picture || t.cube)) out.push("a sentence can only say numbers and letters");
  if (spec.goals.some((g) => g.alone) && !spec.things.some((t) => t.letter)) out.push("no letter can be alone: there isn't one");
  for (const [name, w] of Object.entries({ start: spec.start, answer }))
    for (const side of SIDES)
      for (const [id, n] of Object.entries(w[side])) {
        const t = known.get(id);
        if (!t) out.push(`the ${name} has "${id}", which isn't one of the things`);
        else if (!spec.solve && (n < 0 || n > (t.many || !can.has(id) ? MANY : 1))) out.push(`the ${name} has ${n} of "${id}"`);
        else if (!spec.solve && name === "answer" && (!can.has(id) || spec.fixed === side) && n !== count(spec.start[side], id)) out.push(`the answer has another number of "${id}" on the ${side}, but it can't be moved`);
      }
  if (!spec.solve) {
    for (const side of SIDES) for (const id of Object.keys(spec.start[side])) if (!can.has(id) && !count(answer[side], id)) out.push(`the answer takes "${id}" off, but it can't be moved`);
  } else if (tips(spec, answer)) out.push("the answer isn't level");
  for (const g of spec.goals) for (const id of g.apart ?? []) if (!known.has(id)) out.push(`a goal has "${id}", which isn't one of the things`);
  return out;
}

const PAN = s.record(s.int(-9999, 9999));
const SIDE = s.str(SIDES);
export const BALANCE_WORK = s.obj({ left: PAN, right: PAN });
export const BALANCE_GOAL = s.obj({
  level: s.opt(s.bool()),
  down: s.opt(SIDE),
  sign: s.opt(s.str(SIGNS)),
  apart: s.opt(s.tuple(s.text(), s.text())),
  reads: s.opt(s.arr(s.text(), 1, 4)),
  alone: s.opt(s.bool()),
  most: s.opt(s.int(1, 40)),
  key: s.opt(s.text()),
});
export const BALANCE_PROPS = {
  things: s.arr(s.obj({ id: s.text(), weighs: s.num({ min: 0.001, max: 100_000 }), picture: s.opt(s.str(ICON_NAMES)), cube: s.opt(s.bool()), letter: s.opt(s.text()), many: s.opt(s.bool()) }), 2, 8),
  shelf: s.opt(s.arr(s.text(), 1, 6)),
  fixed: s.opt(SIDE),
  sentence: s.opt(s.bool()),
  solve: s.opt(s.arr(s.str(MOVES), 1, 4)),
  letters: s.opt(s.bool()),
  cut: s.opt(s.int(2, MANY)),
};
