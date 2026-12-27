// Guess my number: each guess is too big or too small, and what is left gets smaller. Halving what is left finds any number
// from 1 to 100 in 7 guesses, which a child finds out by playing.
import { s } from "../schema";

export interface GuessProps {
  /** The number is from 1 to this. */
  to: number;
  /** What Pip is thinking of. Each new game has the next one. */
  secrets: number[];
}
export interface GuessWork {
  /** Which game it is, from 0. */
  game: number;
  /** The guesses in this game. */
  guesses: number[];
}
export interface GuessGoal {
  /** The number was found in at most this many guesses. */
  within: number;
  key?: string;
}
export const secretOf = ({ secrets }: GuessProps, { game }: GuessWork) => secrets[game % secrets.length];
export const isFound = (spec: GuessProps, work: GuessWork) => work.guesses.includes(secretOf(spec, work));
/** The numbers that are left after some guesses: from, to. */
export function left(spec: GuessProps, work: GuessWork): [number, number] {
  const secret = secretOf(spec, work);
  let [from, to] = [1, spec.to];
  for (const g of work.guesses) {
    if (g <= secret) from = Math.max(from, g === secret ? g : g + 1);
    if (g >= secret) to = Math.min(to, g === secret ? g : g - 1);
  }
  return [from, to];
}
/** The most guesses that halving can ever need. */
export const mostGuesses = (n: number) => Math.floor(Math.log2(n)) + 1;
export function guessNote(spec: GuessProps, work: GuessWork): string {
  const g = work.guesses.at(-1);
  if (g === undefined) return `I'm thinking of a number from 1 to ${spec.to}.`;
  const n = work.guesses.length;
  if (isFound(spec, work)) return `Yes, it's ${g}! That took ${n} ${n === 1 ? "guess" : "guesses"}.`;
  const [from, to] = left(spec, work);
  const now = from === to ? `It can only be ${from}!` : `Now it's ${from} to ${to}.`;
  return `${g} is too ${g > secretOf(spec, work) ? "big" : "small"}. ${now}`;
}
export const guessIs = (work: GuessWork, g: GuessGoal, spec: GuessProps) => isFound(spec, work) && work.guesses.length <= g.within;
export function guessProblems(spec: GuessProps & { start: GuessWork; goals: GuessGoal[] }, answer: GuessWork): string[] {
  const out: string[] = [];
  if (spec.secrets.some((n) => n > spec.to)) out.push(`a secret is more than ${spec.to}`);
  if (answer.guesses.some((n) => n > spec.to)) out.push(`a guess is more than ${spec.to}`);
  if (spec.goals.some((g) => g.within < mostGuesses(spec.to))) out.push(`that needs luck: allow ${mostGuesses(spec.to)} guesses`);
  if (spec.goals.some((g) => g.within < spec.to) && spec.secrets.length < 3) out.push("a new game needs a new number: give 3 secrets or more");
  return out;
}
export const GUESS_WORK = s.obj({ game: s.int(0, 99), guesses: s.arr(s.int(1, 1000), 0, 100) });
export const GUESS_GOAL = s.obj({ within: s.int(1, 1000), key: s.opt(s.text()) });
export const GUESS_PROPS = { to: s.int(10, 1000), secrets: s.arr(s.int(1, 1000), 1, 6) };
