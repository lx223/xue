// A lucky dip: a bag of coloured balls, or a spinner with coloured parts. The child chooses what goes in, then tries it as
// often as they like. What comes out is really left to chance, so a lesson can only ask for what is in the bag, how often
// it was tried, and that something has come up at least once.
import { s } from "../schema";
import type { Rng } from "../util/rng";

export const COLOURS = ["red", "blue", "yellow", "green"] as const;
export type Colour = (typeof COLOURS)[number];
export type Amounts = Partial<Record<Colour, number>>;
export interface ChanceWork {
  in: Amounts;
  /** How often each colour has come up since the bag was last changed. */
  got?: Amounts;
}
export const LIKELY = ["impossible", "unlikely", "an even chance", "likely", "certain"] as const;
export type Likely = (typeof LIKELY)[number];
export interface ChanceGoal {
  /** How likely `of` is, in words. */
  of?: Colour;
  is?: Likely;
  /** The chance of `of`, as a fraction. 2 out of 4 is fine for [1, 2]. */
  chance?: [number, number];
  /** The first is more likely than the second. */
  more?: [Colour, Colour];
  /** These are all equally likely (and there are some). */
  same?: Colour[];
  /** How many there are in all. */
  total?: number;
  /** Exactly so many of these. */
  has?: Amounts;
  /** Tried at least so often since the last change. */
  tried?: number;
  /** This colour has come up. */
  seen?: Colour;
  key?: string;
}
export interface ChanceProps {
  look?: "spinner"; // a bag otherwise
  colours: Colour[];
  /** What is in it can't be changed. */
  fixed?: boolean;
  /** The buttons to try it: once, ten times… None: it can only be filled. */
  tries?: number[];
  /** Show how likely this colour is on a line from impossible to certain. */
  line?: Colour;
  /** Show the chance of this colour as "3 out of 4". */
  fraction?: Colour;
}
export const MOST = 10; // balls that fit in the bag

export const sum = (a: Amounts = {}) => Object.values(a).reduce((x, y) => x + y, 0);
export function likely(work: ChanceWork, of: Colour): Likely | undefined {
  const [n, all] = [work.in[of] ?? 0, sum(work.in)];
  if (!all) return undefined;
  return n === 0 ? "impossible" : n === all ? "certain" : n * 2 === all ? "an even chance" : n * 2 < all ? "unlikely" : "likely";
}

/** Try it `times` times. Each ball goes back in before the next try. */
export function tryIt(work: ChanceWork, times: number, rng: Rng): { work: ChanceWork; last: Colour } {
  const all = COLOURS.flatMap((c) => Array.from({ length: work.in[c] ?? 0 }, () => c));
  const got = { ...work.got };
  let last = all[0];
  for (let i = 0; i < times; i++) {
    last = rng.pick(all);
    got[last] = (got[last] ?? 0) + 1;
  }
  return { work: { in: work.in, got }, last };
}

/** Put one in or take one out. The count of what came up starts again, because it is another bag now. */
export function change(work: ChanceWork, colour: Colour, by: 1 | -1): ChanceWork {
  const n = (work.in[colour] ?? 0) + by;
  return n < 0 || sum(work.in) + by > MOST ? work : { in: { ...work.in, [colour]: n } };
}

export function chanceIs(work: ChanceWork, g: ChanceGoal): boolean {
  const n = (c: Colour) => work.in[c] ?? 0;
  const all = sum(work.in);
  if (g.is && likely(work, g.of!) !== g.is) return false;
  if (g.chance && (!all || n(g.of!) * g.chance[1] !== all * g.chance[0])) return false;
  if (g.more && n(g.more[0]) <= n(g.more[1])) return false;
  if (g.same && (!n(g.same[0]) || g.same.some((c) => n(c) !== n(g.same![0])))) return false;
  if (g.total !== undefined && all !== g.total) return false;
  if (g.has && Object.entries(g.has).some(([c, x]) => n(c as Colour) !== x)) return false;
  if (g.tried && sum(work.got) < g.tried) return false;
  return !g.seen || !!work.got?.[g.seen];
}

/** What is wrong with a lucky dip in a lesson. */
export function chanceProblems(spec: ChanceProps & { start: ChanceWork; goals: ChanceGoal[] }, answer: ChanceWork): string[] {
  const out: string[] = [];
  for (const [name, w] of Object.entries({ start: spec.start, answer })) {
    for (const c of Object.keys({ ...w.in, ...w.got }) as Colour[]) if (!spec.colours.includes(c)) out.push(`the ${name} has ${c}, which isn't one of the colours`);
    for (const c of Object.keys(w.got ?? {}) as Colour[]) if (w.got![c] && !w.in[c]) out.push(`in the ${name}, ${c} came up, but there is none`);
    if (sum(w.in) > MOST) out.push(`the ${name} has more than ${MOST}`);
  }
  if (spec.fixed && spec.colours.some((c) => (answer.in[c] ?? 0) !== (spec.start.in[c] ?? 0))) out.push("the answer changes what is in it, but it is fixed");
  if (!spec.tries && (sum(answer.got) || spec.goals.some((g) => g.tried || g.seen))) out.push("it has to be tried, but there are no `tries` buttons");
  for (const g of spec.goals) {
    if ((g.is || g.chance) && !g.of) out.push("a goal with `is` or `chance` needs `of`");
    if (g.seen && !answer.in[g.seen]) out.push(`${g.seen} can never come up`);
  }
  return out;
}

const AMOUNTS = s.obj(Object.fromEntries(COLOURS.map((c) => [c, s.opt(s.int(0, 100_000))])));
const COLOUR = s.str(COLOURS);
export const CHANCE_WORK = s.obj({ in: AMOUNTS, got: s.opt(AMOUNTS) });
export const CHANCE_GOAL = s.obj({
  of: s.opt(COLOUR),
  is: s.opt(s.str(LIKELY)),
  chance: s.opt(s.tuple(s.int(0, MOST), s.int(1, MOST))),
  more: s.opt(s.tuple(COLOUR, COLOUR)),
  same: s.opt(s.arr(COLOUR, 2, 4)),
  total: s.opt(s.int(1, MOST)),
  has: s.opt(AMOUNTS),
  tried: s.opt(s.int(1, 1000)),
  seen: s.opt(COLOUR),
  key: s.opt(s.text()),
});
export const CHANCE_PROPS = {
  look: s.opt(s.str(["spinner"])),
  colours: s.arr(COLOUR, 2, 4),
  fixed: s.opt(s.bool()),
  tries: s.opt(s.arr(s.int(1, 100), 1, 2)),
  line: s.opt(COLOUR),
  fraction: s.opt(COLOUR),
};
