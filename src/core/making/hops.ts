// A sum as hops along a number line: "500 − 199" goes to 500, then 199 back. "3 × 4" is 3 hops of 4. × and ÷ go before + and −.
export const SIGNS = ["+", "−", "×", "÷"] as const;
export type Sign = (typeof SIGNS)[number];
export interface Hop {
  from: number;
  to: number;
  /** What is done: "500", "− 199" or "3 × 4". */
  label: string;
  /** How many equal hops it is drawn as. */
  arcs: number;
}
const isSign = (t: string): t is Sign => (SIGNS as readonly string[]).includes(t);
const tidy = (n: number) => Math.round(n * 1e6) / 1e6;
/** The most equal hops that can still be counted. */
const COUNTABLE = 12;
/** The hops for a sum. A "?" stands for a sign that isn't known yet. Nothing, if it isn't a sum or the sign is missing. */
export function hopsOf(sum: string, sign?: Sign): Hop[] | undefined {
  const tokens = sum.replace("?", sign ?? "?").split(" ");
  const numbers = tokens.filter((_, i) => i % 2 === 0).map((t) => (/^\d[\d,]*(\.\d+)?$/.test(t) ? Number(t.replaceAll(",", "")) : NaN));
  const signs = tokens.filter((_, i) => i % 2 === 1);
  if (tokens.length % 2 === 0 || numbers.some(Number.isNaN) || !signs.every(isSign)) return undefined;
  const hops: Hop[] = [];
  let at = 0;
  const hop = (to: number, label: string, arcs = 1) => {
    hops.push({ from: at, to: tidy(to), label, arcs });
    at = tidy(to);
  };
  for (let i = 0; i < numbers.length; ) {
    // a part is numbers joined by × and ÷: it is worked out before it is added or taken away
    let end = i + 1;
    while (signs[end - 1] === "×" || signs[end - 1] === "÷") end++;
    const [part, by] = [numbers.slice(i, end), signs.slice(i, end - 1)];
    const lead = i ? signs[i - 1] : undefined;
    const text = tokens.slice(i * 2, end * 2 - 1).join(" ");
    const worth = part.slice(1).reduce((v, n, k) => (by[k] === "×" ? v * n : v / n), part[0]);
    const lots = by.length === 1 && by[0] === "×" ? (part.find((n) => n > 0 && n <= COUNTABLE) ?? 1) : 1;
    if (lead) hop(lead === "+" ? at + worth : at - worth, `${lead} ${text}`, lots);
    else if (by.includes("÷")) {
      hop(part[0], String(tokens[0]));
      part.slice(1).forEach((n, k) => hop(by[k] === "×" ? at * n : at / n, `${by[k]} ${n}`));
    } else hop(worth, text, lots);
    i = end;
  }
  return hops;
}
export const worthOf = (sum: string, sign?: Sign): number => hopsOf(sum, sign)?.at(-1)!.to ?? NaN;
