// The number machine: press a number and that many come out, so a child finds out what a number is worth by making it. Ducks for
// little numbers, blocks for hundreds, tens and ones, and what each digit is worth for numbers up to millions.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { numberToWords } from "../items/words";
import { s } from "../schema";

export const PLACES = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions"] as const;
export type Place = (typeof PLACES)[number];
export interface Round {
  /** What to make: "Make four ducks." It is read aloud, so it doesn't have to be read. */
  say: string;
  make?: number;
  /** Or any number with this digit in this place. */
  digit?: number;
  place?: Place;
}
export interface NumberProps {
  shows: "things" | "blocks" | "places";
  /** things: a picture, and the word for one and for many of them. */
  thing?: { icon: IconName; one: string; many: string };
  /** Whole numbers to press, for children who don't write numbers yet. Without them there are keys for the digits. */
  keys?: number[];
  rounds: Round[];
}
export interface NumberWork {
  /** The numbers that were made, in order. */
  did: number[];
}
export interface NumberGoal {
  /** This many rounds are done, or all of them. */
  done: number | true;
  key?: string;
}
/** The biggest number each picture can show. */
export const MOST = { things: 20, blocks: 9999, places: 9_999_999 } as const;
export const digitIn = (n: number, place: Place) => Math.floor(n / 10 ** PLACES.indexOf(place)) % 10;
const has = (n: number, place: Place) => n >= 10 ** PLACES.indexOf(place);
export const roundIs = (r: Round, n: number) => (r.make !== undefined ? n === r.make : has(n, r.place!) && digitIn(n, r.place!) === r.digit);
/** How many rounds are done. */
export function turnOf({ rounds }: NumberProps, did: number[]): number {
  let turn = 0;
  for (const n of did) if (rounds[turn] && roundIs(rounds[turn], n)) turn++;
  return turn;
}
/** The number in columns, from the biggest place: each with its digit and what it is worth. */
export function columns(n: number): { place: Place; digit: number; worth: number }[] {
  return [...String(n)].map((d, i, all) => {
    const at = all.length - 1 - i;
    return { place: PLACES[at], digit: Number(d), worth: Number(d) * 10 ** at };
  });
}
/** What is seen and said when a number comes out. */
export function madeNote(spec: NumberProps, did: number[]): { ok: boolean; note: string; aloud: string } {
  const n = did.at(-1)!;
  const round = spec.rounds[turnOf(spec, did.slice(0, -1))];
  const ok = !!round && roundIs(round, n);
  const { thing } = spec;
  const what = thing ? ` ${n === 1 ? thing.one : thing.many}` : "";
  const [shown, said] = [`${n.toLocaleString("en-GB")}${what}`, `${numberToWords(n)}${what}`];
  if (ok) return { ok, note: `Yes! ${shown}.`, aloud: `Yes! ${said}.` };
  if (round?.digit === undefined) return { ok, note: `That's ${shown}.`, aloud: `That's ${said}.` };
  const where = columns(n).filter((c) => c.digit === round.digit);
  const why = where.length ? `The ${round.digit} is in the ${where[0].place} place.` : `There's no ${round.digit} in ${n.toLocaleString("en-GB")}.`;
  return { ok, note: why, aloud: why };
}
export const numberIs = (work: NumberWork, g: NumberGoal, spec: NumberProps) => turnOf(spec, work.did) >= (g.done === true ? spec.rounds.length : g.done);
export function numberProblems(spec: NumberProps & { start: NumberWork }, answer: NumberWork): string[] {
  const out: string[] = [];
  const { shows, thing, keys, rounds } = spec;
  if ((shows === "things") !== !!thing) out.push("`thing` is for showing things, and they need it");
  for (const r of rounds) {
    if ((r.make === undefined) === (r.digit === undefined || !r.place)) out.push(`"${r.say}" needs \`make\`, or \`digit\` and \`place\``);
    else if (r.make !== undefined && r.make > MOST[shows]) out.push(`${r.make} is too big to show`);
    if (r.make !== undefined && keys && !keys.includes(r.make)) out.push(`there is no key for ${r.make}`);
    if (r.digit === 0) out.push("a round can't ask for a 0 in a place: ask for the whole number");
  }
  if ([...spec.start.did, ...answer.did].some((n) => n > MOST[shows] || (keys && !keys.includes(n)))) out.push("a number was made that can't be");
  return out;
}
export const NUMBER_WORK = s.obj({ did: s.arr(s.int(0, MOST.places), 0, 40) });
export const NUMBER_GOAL = s.obj({ done: s.union(s.lit(true), s.int(1, 6)), key: s.opt(s.text()) });
export const NUMBER_PROPS = {
  shows: s.str(["things", "blocks", "places"]),
  thing: s.opt(s.obj({ icon: s.str(ICON_NAMES), one: s.text(), many: s.text() })),
  keys: s.opt(s.arr(s.int(0, 100), 2, 12)),
  rounds: s.arr(s.obj({ say: s.text(), make: s.opt(s.int(0, MOST.places)), digit: s.opt(s.int(0, 9)), place: s.opt(s.str([...PLACES])) }), 1, 6),
};
