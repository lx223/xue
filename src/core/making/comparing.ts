// Side by side: two things that can only be compared fairly after something is done to them. Ribbons are lined up, towers come
// down from their boxes, rows are matched one to one, a full jug is poured into the other, bars are cut into equal parts,
// numbers are moved until their places line up, money is counted,
// and sums are hopped along a line. Then the child says which is more.
import { type Hop, hopsOf, type Sign, SIGNS, worthOf } from "./hops";
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s, type Schema } from "../schema";

export type Pair<T> = [T, T];
/** Each kind has its two sides, always in the order a (on the left, or on top), b. */
export type Look =
  /** Ribbons that lie along, towers that stand up (`up`), or trains of cubes. */
  | { kind: "lengths"; long: Pair<number>; up?: boolean; cubes?: boolean }
  /** Two rows of things. `gap`: how far apart each row is spread, 1 is close together. */
  | { kind: "rows"; count: Pair<number>; pictures: Pair<IconName>; gap?: Pair<number> }
  /** Two jugs, as wide and high as they are drawn. What each holds is its width times its height. */
  | { kind: "jugs"; size: Pair<Pair<number>> }
  /** Fractions to make, written "3/4" or "1 3/4", by cutting a bar and colouring its parts. `cuts`: how it can be cut. */
  | { kind: "bars"; make: Pair<string>; cuts: number[] }
  /**
   * Numbers to put on a number line. It has a number every `every`, small marks every `mark`, and flags move `snap` at a time.
   * A flag may be `near` away from its place.
   */
  | { kind: "line"; numbers: Pair<number>; min: number; max: number; every: number; mark?: number; snap: number; near?: number }
  /** Numbers in a place value chart, such as "0.48". */
  | { kind: "places"; numbers: Pair<string> }
  /** Two purses of coins and notes to count, in pence. A number instead of coins is a price. */
  | { kind: "coins"; piles: Pair<number[] | number> }
  /**
   * Two sums to hop along one number line. One of them may have a "?" in place of a sign, to choose from `signs`.
   * `hide`: only where they land is shown, and no numbers. `from`, `to`: the part of the line that is drawn.
   */
  | { kind: "hops"; sums: Pair<string>; signs?: Sign[]; hide?: boolean; from?: number; to?: number };
export interface CompareProps {
  look: Look;
  names?: Pair<string>;
  /** Asked above the answers. */
  ask?: string;
  /** What the answers say: a, b, and the same. Without them the answers are the signs >, < and =. */
  words?: [string, string] | [string, string, string];
  /** The answer is the one that is less: shorter, fewer, lower. */
  less?: boolean;
}
/** How long a ribbon and the space before it can be together. */
export const SPACE = 14;
export function namesOf({ look, names }: CompareProps): Pair<string> {
  if (names) return names;
  if (look.kind === "bars") return look.make;
  if (look.kind === "places") return look.numbers;
  if (look.kind === "hops") return look.sums;
  return look.kind === "line" ? [String(look.numbers[0]), String(look.numbers[1])] : ["A", "B"];
}
export type Pick = "a" | "b" | "same";
export interface Bar {
  cut: number;
  on: number;
}
export interface CompareWork {
  /** lengths: how far from the edge each one begins. line: where each flag is. places: how many places too far right each one is, or too far left (−). */
  at?: Pair<number>;
  /** rows: how many pairs are joined. */
  pairs?: number;
  /** jugs: which one was filled and poured into the other. */
  poured?: "a" | "b";
  bars?: Pair<Bar>;
  /** coins: which have been counted from each purse, by their place in it. */
  counted?: Pair<number[]>;
  /** hops: how many hops each one has made, and the sign chosen for the "?". */
  hops?: Pair<number>;
  sign?: Sign;
  /** places: the column being looked at, counted from the ones: tens is 1, tenths is −1. */
  col?: number;
  pick?: Pick;
}
export interface CompareGoal {
  /** They can be compared fairly now. */
  fair?: true;
  /** hops: both land on the same place, so the sign is right. */
  level?: true;
  /** What is said is true. */
  pick?: true;
  key?: string;
}

/** "1 3/4" as wholes, parts and how many parts make a whole. */
export function readFraction(text: string): { whole: number; n: number; d: number } | undefined {
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(text);
  if (m) return { whole: Number(m[1] ?? 0), n: Number(m[2]), d: Number(m[3]) };
  return /^\d+$/.test(text) ? { whole: Number(text), n: 0, d: 1 } : undefined;
}
/** How many wholes are drawn for this fraction. */
export const barsFor = (text: string) => {
  const { whole, n, d } = readFraction(text)!;
  return Math.max(1, Math.ceil(whole + n / d));
};
/** The digit in a column of a number: "0.48" has 4 in −1 and nothing in −3. */
export function digitAt(number: string, col: number): string {
  const [whole, part = ""] = number.split(".");
  return (col >= 0 ? whole[whole.length - 1 - col] : part[-col - 1]) ?? "";
}
/** The columns that two numbers need, from the biggest place to the smallest. */
export function columnsOf(numbers: Pair<string>): number[] {
  const cut = numbers.map((n) => n.split("."));
  const top = Math.max(...cut.map(([w]) => w.length)) - 1;
  const end = -Math.max(...cut.map(([, p = ""]) => p.length));
  return Array.from({ length: top - end + 1 }, (_, i) => top - i);
}
/** Whether a number moved this many places to the right is still on the chart. */
export function fits(numbers: Pair<string>, i: 0 | 1, by: number): boolean {
  const cols = columnsOf(numbers);
  const own = columnsOf([numbers[i], numbers[i]]);
  return own[0] - by <= cols[0] && own.at(-1)! - by >= cols.at(-1)!;
}
/** The first column, from the left, where the digits are not the same. An empty place counts as 0. */
export const firstDifference = (numbers: Pair<string>) => columnsOf(numbers).find((c) => (digitAt(numbers[0], c) || "0") !== (digitAt(numbers[1], c) || "0"));

export const total = (coins: number[]) => coins.reduce((sum, c) => sum + c, 0);
/** What has been counted so far, in pence. */
export const countedSoFar = (pile: number[], counted: number[] = []) => total(counted.map((n) => pile[n]));
export function sizes(look: Look, sign?: Sign): Pair<number> {
  const both = <T>(p: Pair<T>, f: (x: T) => number): Pair<number> => [f(p[0]), f(p[1])];
  if (look.kind === "lengths") return look.long;
  if (look.kind === "rows") return look.count;
  if (look.kind === "line") return look.numbers;
  if (look.kind === "jugs") return both(look.size, ([w, h]) => w * h);
  if (look.kind === "places") return both(look.numbers, Number);
  if (look.kind === "hops") return both(look.sums, (t) => worthOf(t, sign));
  if (look.kind === "coins") return both(look.piles, (p) => (typeof p === "number" ? p : total(p)));
  return both(look.make, (t) => {
    const { whole, n, d } = readFraction(t)!;
    return whole + n / d;
  });
}
export function truth({ look, less }: CompareProps): Pick {
  const [a, b] = sizes(look);
  if (Math.abs(a - b) < 1e-9) return "same";
  return a > b === !less ? "a" : "b";
}

/** Whether the two can be compared fairly now. */
export function isFair({ look }: CompareProps, work: CompareWork): boolean {
  if (look.kind === "lengths") return !!work.at && work.at[0] === work.at[1];
  if (look.kind === "line") return look.numbers.every((_, i) => onSpot(look, work, i as 0 | 1));
  if (look.kind === "rows") return work.pairs === Math.min(...look.count);
  if (look.kind === "jugs") return !!work.poured;
  if (look.kind === "hops") return look.sums.every((t, i) => work.hops?.[i] === hopsOf(t, work.sign)?.length);
  if (look.kind === "coins") return look.piles.every((p, i) => typeof p === "number" || new Set(work.counted?.[i]).size === p.length);
  if (look.kind === "bars") return look.make.every((_, i) => barIs(look, work, i as 0 | 1));
  return !work.at?.some(Boolean) && work.col === firstDifference(look.numbers);
}
/** Whether a flag is where its number belongs. */
export const onSpot = (look: Look & { kind: "line" }, work: CompareWork, i: 0 | 1) => Math.abs((work.at?.[i] ?? NaN) - look.numbers[i]) <= (look.near ?? 0) + 1e-9;
/** Whether a bar shows its fraction. Other equal parts are fine too: 2/4 is a half. */
export function barIs(look: Look & { kind: "bars" }, work: CompareWork, i: 0 | 1): boolean {
  const { whole, n, d } = readFraction(look.make[i])!;
  const bar = work.bars?.[i];
  return !!bar && bar.cut === d && bar.on === whole * d + n;
}
export const comparedIs = (work: CompareWork, g: CompareGoal, spec: CompareProps) => (!g.fair || isFair(spec, work)) && (!g.level || isLevel(spec, work)) && (!g.pick || work.pick === truth(spec));

function isLevel({ look }: CompareProps, work: CompareWork): boolean {
  const [a, b] = sizes(look, work.sign);
  return Math.abs(a - b) < 1e-9;
}

/** What a jug has in it after pouring a full one into the other, as parts of what each can hold. */
export function levels({ look }: { look: Look & { kind: "jugs" } }, poured?: "a" | "b"): Pair<number> {
  const [a, b] = sizes(look);
  if (!poured) return [0, 0];
  return poured === "a" ? [Math.max(0, a - b) / a, Math.min(1, a / b)] : [Math.min(1, b / a), Math.max(0, b - a) / b];
}

export function compareProblems(spec: CompareProps & { start: CompareWork; goals: CompareGoal[] }, answer: CompareWork): string[] {
  const out: string[] = [];
  const { look, words, less, goals } = spec;
  const [one, other] = namesOf(spec);
  if (one === other) out.push(`both are called "${one}": give them \`names\``);
  if (look.kind === "lengths") {
    for (const [name, { at }] of Object.entries({ start: spec.start, answer }))
      if (!at) out.push(`the ${name} needs \`at\``);
      else if (look.long.some((l, i) => at[i] < 0 || l + at[i] > SPACE)) out.push(`an end goes off the side in the ${name}: \`at\` and \`long\` together can be ${SPACE} at most`);
  }
  if (look.kind === "line") {
    const { min, max, every, snap, numbers } = look;
    if (numbers.some((n) => n < min || n > max)) out.push("a number isn't on the line");
    if ((max - min) / every > 11) out.push("too many numbers are written on the line");
    if ((max - min) / snap > 101) out.push("the flags move too little at a time");
    if (!spec.start.at) out.push("the start needs `at`: where each flag is");
  }
  if (look.kind === "rows" && look.count.some((n, i) => n * (look.gap?.[i] ?? 1) > 12)) out.push("a row is too wide: count times gap can be 12 at most");
  if (look.kind === "bars")
    for (const t of look.make) {
      const f = readFraction(t);
      if (!f || !f.d) out.push(`"${t}" isn't a fraction`);
      else if (!look.cuts.includes(f.d)) out.push(`"${t}" needs a bar cut into ${f.d}`);
      else if (barsFor(t) > 3) out.push(`"${t}" needs too many bars`);
    }
  if (look.kind === "places") {
    if (look.numbers.some((n) => !/^\d+(\.\d+)?$/.test(n))) out.push("the numbers can only have digits and a point");
    else if (columnsOf(look.numbers).length > 8) out.push("too many places to fit on a phone");
    else if (look.numbers.some((_, i) => !fits(look.numbers, i as 0 | 1, spec.start.at?.[i] ?? 0))) out.push("a number starts off the side of the chart");
  }
  if (look.kind === "hops") {
    const { sums, signs } = look;
    const asked = sums.filter((t) => t.includes("?")).length;
    const all = (signs ?? [undefined]).map((sign) => sums.map((t) => hopsOf(t, sign)));
    if (all.some((pair) => pair.some((h) => !h))) out.push('a sum is written "500 − 199", with a space on each side of the sign');
    else if (all.flat().some((h: Hop[] | undefined) => h!.some((x) => x.to < 0))) out.push("a hop goes below zero");
    if (asked !== (signs ? 1 : 0)) out.push('`signs` needs one "?", and a "?" needs `signs`');
    if (signs && signs.filter((sign) => isLevel(spec, { sign })).length !== 1) out.push("exactly one sign must make both sides the same");
    if (!!signs !== goals.some((g) => g.level) || (signs && goals.some((g) => g.pick))) out.push("a missing sign goes with the goal `level`, and nothing else does");
  }
  if (look.kind === "coins") {
    const counted = [spec.start, answer].flatMap((w) => w.counted?.map((c, i) => [c, look.piles[i]] as const) ?? []);
    if (look.piles.every((p) => typeof p === "number")) out.push("one side needs coins to count");
    if (look.piles.some((p) => typeof p !== "number" && p.some((c) => !MONEY.includes(c)))) out.push("there is no such coin or note");
    if (counted.some(([c, p]) => new Set(c).size < c.length || c.some((n) => typeof p === "number" || n >= p.length))) out.push("a coin is counted twice, or isn't there");
    if (!words) out.push("money needs words");
  }
  if (less && !words) out.push("signs always say which is greater, so `less` needs words");
  if (words && words.length < 3 && truth(spec) === "same") out.push("they are the same, but that can't be said");
  if (!goals.some((g) => g.fair)) out.push("a goal needs `fair`, or it can be guessed by looking");
  if (answer.pick && answer.pick !== truth(spec)) out.push(`the answer says ${answer.pick}, but it is ${truth(spec)}`);
  if (spec.start.pick) out.push("the start can't have the answer picked");
  return out;
}

const MONEY = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const pair = (x: Schema) => s.tuple(x, x);
const BAR = s.obj({ cut: s.int(1, 12), on: s.int(0, 36) });
export const COMPARE_WORK = s.obj({
  at: s.opt(pair(s.num({ min: -8, max: 10_000_000 }))),
  pairs: s.opt(s.int(0, 12)),
  poured: s.opt(s.str(["a", "b"])),
  bars: s.opt(pair(BAR)),
  counted: s.opt(pair(s.arr(s.int(0, 9), 0, 10))),
  hops: s.opt(pair(s.int(0, 9))),
  sign: s.opt(s.str([...SIGNS])),
  col: s.opt(s.int(-3, 7)),
  pick: s.opt(s.str(["a", "b", "same"])),
});
export const COMPARE_GOAL = s.obj({ fair: s.opt(s.bool()), level: s.opt(s.bool()), pick: s.opt(s.bool()), key: s.opt(s.text()) });
const FRACTION = s.custom('a fraction such as "3/4" or "1 3/4"', (v, path) => (typeof v === "string" && readFraction(v)?.d ? [] : [`${path}: expected a fraction such as "3/4", got ${JSON.stringify(v)}`]));
export const COMPARE_PROPS = {
  look: s.tagged("kind", {
    lengths: s.obj({ kind: s.lit("lengths"), long: pair(s.num({ min: 0.5, max: SPACE })), up: s.opt(s.bool()), cubes: s.opt(s.bool()) }),
    line: s.obj({ kind: s.lit("line"), numbers: pair(s.num()), min: s.num({ min: 0 }), max: s.num(), every: s.num({ min: 0.01 }), mark: s.opt(s.num({ min: 0.01 })), snap: s.num({ min: 0.01 }), near: s.opt(s.num({ min: 0 })) }),
    rows: s.obj({ kind: s.lit("rows"), count: pair(s.int(1, 12)), pictures: pair(s.str(ICON_NAMES)), gap: s.opt(pair(s.num({ min: 1, max: 4 }))) }),
    jugs: s.obj({ kind: s.lit("jugs"), size: pair(pair(s.num({ min: 1, max: 10 }))) }),
    bars: s.obj({ kind: s.lit("bars"), make: pair(FRACTION), cuts: s.arr(s.int(1, 12), 1, 6) }),
    places: s.obj({ kind: s.lit("places"), numbers: pair(s.text()) }),
    hops: s.obj({ kind: s.lit("hops"), sums: pair(s.text()), signs: s.opt(s.arr(s.str([...SIGNS]), 2, 4)), hide: s.opt(s.bool()), from: s.opt(s.num({ min: 0 })), to: s.opt(s.num()) }),
    coins: s.obj({ kind: s.lit("coins"), piles: pair(s.union(s.int(1, 10_000), s.arr(s.int(1, 5000), 1, 10))) }),
  }),
  names: s.opt(pair(s.text())),
  ask: s.opt(s.text()),
  words: s.opt(s.arr(s.text(), 2, 3)),
  less: s.opt(s.bool()),
};
