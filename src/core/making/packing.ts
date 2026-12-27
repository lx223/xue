// Pack it: put a number of things in equal rows and see if any are left over. That is all it takes to find even numbers,
// multiples, factors, primes and square numbers, so nobody has to be told.
import { s } from "../schema";

export interface PackProps {
  /** One number to pack in many ways, or some numbers to pack in one way. */
  numbers: number[];
  /** How many go in a row. Without it, the child chooses. */
  by?: number;
  /** The row lengths to choose from. Without them, any length up to the number itself. */
  rows?: number[];
  /** What is being decided about each number. */
  about?: "fits" | "prime" | "square";
  /** What the answers say. fits: yes, no. prime: prime, composite, neither. square: yes, no. */
  words?: string[];
}
export interface Pack {
  n: number;
  by: number;
}
export interface PackWork {
  /** Everything that was packed, in order. */
  did: Pack[];
  /** What was said about each number: the place of the word in `words`. −1: nothing yet. */
  said?: number[];
}
export interface PackGoal {
  /** These row lengths were tried, whatever came out. */
  tried?: number[];
  /** Every way to make equal rows was found: 2 rows of 6 is the same find as 6 rows of 2. */
  found?: true;
  /** Every number was packed. */
  packed?: true;
  /** What is said about every number is true. */
  said?: true;
  key?: string;
}
export const MOST = 120;
export const factorsOf = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((k) => n % k === 0);
/** The pairs of factors found so far, the smaller number first: [2, 6] for 12. */
export function pairsFound(n: number, did: Pack[]): [number, number][] {
  const found = new Set(did.filter((p) => p.n === n && n % p.by === 0).map((p) => Math.min(p.by, n / p.by)));
  return [...found].sort((a, b) => a - b).map((k) => [k, n / k]);
}
export const allFound = (n: number, did: Pack[]) => pairsFound(n, did).length === factorsOf(n).filter((k) => k * k <= n).length;
/** Which word is true of a number. */
export function verdict({ about = "fits", by = 1 }: PackProps, n: number): number {
  if (about === "fits") return n % by === 0 ? 0 : 1;
  if (about === "square") return Number.isInteger(Math.sqrt(n)) ? 0 : 1;
  return n === 1 ? 2 : factorsOf(n).length === 2 ? 0 : 1;
}
const of = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
/** What is seen when things are packed: "7 rows of 6, and 4 left over." */
export function packNote({ n, by }: Pack): string {
  const [rows, left] = [Math.floor(n / by), n % by];
  if (!rows) return `${n} can't fill one row of ${by}!`;
  if (left) return `${of(rows, "row")} of ${by}, and ${left} left over.`;
  return rows === by && n > 1 ? `${rows} rows of ${by}. A square!` : `${of(rows, "row")} of ${by}. None left over!`;
}
export function packIs(work: PackWork, g: PackGoal, spec: PackProps): boolean {
  const { numbers } = spec;
  if (g.tried && !g.tried.every((by) => work.did.some((p) => p.n === numbers[0] && p.by === by))) return false;
  if (g.found && !allFound(numbers[0], work.did)) return false;
  if (g.packed && !numbers.every((n) => work.did.some((p) => p.n === n))) return false;
  return !g.said || numbers.every((n, i) => work.said?.[i] === verdict(spec, n));
}
export function packProblems(spec: PackProps & { start: PackWork; goals: PackGoal[] }, answer: PackWork): string[] {
  const out: string[] = [];
  const { numbers, by, rows, about, words, goals } = spec;
  const need = about === "prime" ? 3 : 2;
  if (new Set(numbers).size < numbers.length) out.push("a number is there twice");
  if (by && rows) out.push("use `by` or `rows`, not both");
  if (about === "fits" && !by) out.push("`fits` needs `by`: how many in a row");
  if (goals.some((g) => g.said) && words?.length !== need) out.push(`there must be ${need} words to say`);
  if (numbers.length > 1 && goals.some((g) => g.tried || g.found)) out.push("trying row lengths is for one number at a time");
  if (goals.some((g) => g.found) && rows && !factorsOf(numbers[0]).filter((k) => k * k <= numbers[0]).every((k) => rows.includes(k) || rows.includes(numbers[0] / k))) out.push("a way to make equal rows can't be chosen");
  for (const w of [spec.start, answer]) {
    if (w.did.some((p) => !numbers.includes(p.n) || (by && p.by !== by) || (rows && !rows.includes(p.by)) || p.by > Math.max(p.n, by ?? 0, ...(rows ?? [])))) out.push("something was packed in a way that can't be chosen");
    if (w.said && w.said.length !== numbers.length) out.push("`said` needs one answer for each number");
  }
  return out;
}
const N = s.int(1, MOST);
export const PACK_WORK = s.obj({ did: s.arr(s.obj({ n: N, by: N }), 0, 60), said: s.opt(s.arr(s.int(-1, 2), 1, 6)) });
export const PACK_GOAL = s.obj({ tried: s.opt(s.arr(N, 1, 12)), found: s.opt(s.lit(true)), packed: s.opt(s.lit(true)), said: s.opt(s.lit(true)), key: s.opt(s.text()) });
export const PACK_PROPS = {
  numbers: s.arr(N, 1, 6),
  by: s.opt(N),
  rows: s.opt(s.arr(N, 2, 12)),
  about: s.opt(s.str(["fits", "prime", "square"])),
  words: s.opt(s.arr(s.text(), 2, 3)),
};
