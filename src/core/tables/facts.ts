// Times-table facts: what there is to learn, in what order, and what to say about each one. Pure data and rules.

/** The module covers 1 × 1 to MAX_FACTOR × MAX_FACTOR. To go further, raise this and add the new tables to LEARN_ORDER and TRICKS. */
export const MAX_FACTOR = 9;

/** The order Pip suggests: the tables schools teach first (2, 5), then 3, 4 and 8, then 6, 9 and 7. */
export const LEARN_ORDER = [2, 5, 1, 3, 4, 8, 6, 9, 7];

/** `a × b`, read as "a rows of b". */
export interface Fact {
  a: number;
  b: number;
}

/** "product": 3 × 4 = ?   "missing": 3 × ? = 12 */
export type FactForm = "product" | "missing";

export interface Question extends Fact {
  form: FactForm;
}

export const FACTORS = Array.from({ length: MAX_FACTOR }, (_, i) => i + 1);

/** 3 × 4 and 4 × 3 are one thing to remember, so they share a key (and a memory). */
export const factKey = ({ a, b }: Fact) => `${Math.min(a, b)}x${Math.max(a, b)}`;

export const flip = ({ a, b }: Fact): Fact => ({ a: b, b: a });

/** The n times table as schools write it: 1 × n, 2 × n, 3 × n … */
export const tableFacts = (n: number): Fact[] => FACTORS.map((a) => ({ a, b: n }));

/** Every fact once, smaller number first (45 of them up to 9 × 9). */
export const ALL_FACTS: Fact[] = FACTORS.flatMap((a) => FACTORS.filter((b) => b >= a).map((b) => ({ a, b })));

export const answerOf = (q: Question) => (q.form === "product" ? q.a * q.b : q.b);

export const factText = ({ a, b }: Fact) => `${a} × ${b} = ${a * b}`;

export const askText = (q: Question) => (q.form === "product" ? `What is ${q.a} × ${q.b}?` : `${q.a} times what makes ${q.a * q.b}?`);

const rows = (n: number) => (n === 1 ? "1 row" : `${n} rows`);

/** What Pip says while the rows appear. */
export function showText({ a, b }: Fact): string {
  const turned = a === b ? "" : ` Turn it round: ${b} × ${a} is ${a * b} too!`;
  return `${rows(a)} of ${b} ${a === 1 ? "makes" : "make"} ${a * b}.${turned}`;
}

/** The idea that makes each table easier. */
export const TRICKS: Record<number, string> = {
  1: "One row of a number is just that number. Easy!",
  2: "Times 2 is doubling. 2 × 6 is 6 and 6.",
  3: "For times 3, double the number, then add it once more.",
  4: "For times 4, double the number, then double again.",
  5: "Count in 5s. The answers always end in 5 or 0.",
  6: "For times 6, do times 5, then add one more.",
  7: "Times 7 is times 5 and times 2 put together.",
  8: "For times 8, double, double, and double again.",
  9: "For times 9, do 10 lots, then take one lot away.",
};

/** A way to work the fact out, without giving the answer. Uses whichever of the two numbers has the easier trick.
 * Starts with a word: after "We want 6 rows of 7." a digit would read as 7.5. */
export function hintText(q: Question): string {
  if (q.form === "missing") return `There ${q.a === 1 ? "is 1 row" : `are ${q.a} rows`}. How many are in each row?`;
  const has = (n: number) => q.a === n || q.b === n;
  const other = (n: number) => (q.a === n ? q.b : q.a);
  if (has(1)) return `It's one row of ${other(1)}. How many is that?`;
  if (has(2)) return `Double ${other(2)}. What is ${other(2)} add ${other(2)}?`;
  if (has(5)) return `Count in 5s, ${other(5)} times. 5, 10…`;
  if (has(9)) return `Start with 10 lots of ${other(9)}. That's ${10 * other(9)}. Now take one ${other(9)} away.`;
  if (has(4)) return `Double ${other(4)} is ${2 * other(4)}. Now double again.`;
  if (has(3)) return `Double ${other(3)} is ${2 * other(3)}. Now add one more ${other(3)}.`;
  if (has(6)) return `Start with 5 lots of ${other(6)}. That's ${5 * other(6)}. Now add one more ${other(6)}.`;
  if (has(8)) return `Double ${other(8)} is ${2 * other(8)}. Double again is ${4 * other(8)}. Now double once more.`;
  return `Start with 5 lots of 7. That's 35, and 2 lots of 7 is 14. Put them together.`;
}

/** Pip's reaction to a wrong answer: say what the child's answer would be right for, when we can tell. */
export function missText(q: Question, response: number): string {
  const { a, b } = q;
  const total = a * b;
  if (q.form === "missing") {
    if (response === total) return `${total} is how many there are altogether.`;
    if (response >= 1 && response <= 12) return `${a} × ${response} is ${a * response}. We need ${total}.`;
    return "Not quite.";
  }
  if (response === a + b) return `That's ${a} add ${b}. We want ${rows(a)} of ${b}.`;
  if (response === total + b || response === total + a) return "So close! That's one lot too many.";
  if (response > 0 && (response === total - b || response === total - a)) return "So close! That's one lot too few.";
  if (total >= 12 && response === (total % 10) * 10 + Math.floor(total / 10)) return "You have the right digits. Try them the other way round.";
  return "Not quite.";
}
