// The spelling shop: write a label with letter tiles, send it, and what comes back is exactly what was written. A pear is a
// pear, a pair is two socks, and nobody has ever heard of a "pare". Words with no picture are heard in a sentence.
// With `cover`, the word is seen first, then covered up and written from memory: look, cover, write, check.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

export interface SpellOrder {
  word: string;
  /** What comes back when it is right. It is also what the child sees first, unless there is a clue. */
  pictures?: IconName[];
  /** A sentence with `__` for the word. It is read out with the word in it. */
  clue?: string;
  /** The word with its tricky part in brackets: "bec[au]se". Shown before it is covered. */
  tricky?: string;
  /** What Pip says when it comes back right. */
  done?: string;
}
export interface SpellProps {
  orders: SpellOrder[];
  /** One spelling of one sound each, or one letter. Each can be used again and again. */
  keys: string[];
  /** One sentence with a `__` for each word, in order. */
  line?: string;
  cover?: boolean;
  /** What comes back for other spellings. It can be the word of another order: a pair, when a pear was wanted. */
  sent?: Record<string, { says: string; pictures?: IconName[] }>;
  /** For questions: nothing is sent, and nothing says what is wrong. */
  quiet?: boolean;
}
export interface SpellWork {
  /** The tiles in each word so far. */
  wrote: string[][];
}
export interface SpellGoal {
  /** These words are right, counted from 0. Without it, all of them. */
  orders?: number[];
  key?: string;
}
/** What comes back when a word is sent. `good`: how many letters are right before the first wrong one. */
export interface Delivery {
  right: boolean;
  text: string;
  pictures?: IconName[];
  good: number;
}

export const written = (work: SpellWork, i: number) => work.wrote[i].join("");
export const GAP = "__";
/** The sentence with the words in it, to read out. */
export function sentenceFor({ line, orders }: SpellProps, i: number): string {
  if (!line) return orders[i].clue?.replace(GAP, orders[i].word) ?? orders[i].word;
  return orders.reduce((text, { word }) => text.replace(GAP, word), line);
}
export function send({ orders, sent }: SpellProps, work: SpellWork, i: number): Delivery {
  const { word, pictures, done } = orders[i];
  const got = written(work, i);
  if (got === word) return { right: true, text: done ?? word, pictures, good: word.length };
  let good = 0;
  while (good < got.length && got[good] === word[good]) good++;
  const known = sent?.[got];
  if (known) return { right: false, text: known.says, pictures: known.pictures, good };
  if (good === got.length) return { right: false, text: "Right so far! But something is missing at the end.", good };
  if (good === word.length) return { right: false, text: "Nearly! There's something extra at the end.", good };
  if (!good) return { right: false, text: "Nothing came back. How does the word start?", good };
  return { right: false, text: `Nothing came back. The first ${good === 1 ? "letter is" : `${good} letters are`} right. Then look again.`, good };
}
/** Writes a tile at the end, or in the place of another. */
export function write(work: SpellWork, i: number, key: string, place?: number): SpellWork {
  return { wrote: work.wrote.map((w, n) => (n !== i ? w : place === undefined ? [...w, key] : w.map((k, at) => (at === place ? key : k)))) };
}
/** Rubs out one tile: the last one, or the one at a place. */
export const rub = (work: SpellWork, i: number, place?: number): SpellWork => ({ wrote: work.wrote.map((w, n) => (n === i ? w.filter((_, k) => k !== (place ?? w.length - 1)) : w)) });

export const spellingIs = (work: SpellWork, g: SpellGoal, { orders }: SpellProps) => (g.orders ?? orders.map((_, i) => i)).every((i) => written(work, i) === orders[i].word);

/** Whether a word can be written with these tiles. */
export function canWrite(word: string, keys: string[]): boolean {
  return !word || keys.some((k) => word.startsWith(k) && canWrite(word.slice(k.length), keys));
}
export function spellProblems(spec: SpellProps & { start: SpellWork; goals: SpellGoal[] }, answer: SpellWork): string[] {
  const out: string[] = [];
  const { orders, keys, line, sent = {}, cover, quiet } = spec;
  if (new Set(keys).size < keys.length) out.push("the same tile is there twice");
  if (new Set(orders.map((o) => o.word)).size < orders.length) out.push("the same word is there twice");
  if (line && line.split(GAP).length - 1 !== orders.length) out.push(`the line needs ${orders.length} gaps`);
  if (cover && quiet) out.push("a question can't show the word first");
  for (const { word, clue, pictures, tricky } of orders) {
    if (!canWrite(word, keys)) out.push(`"${word}" can't be written with these tiles`);
    if (clue && clue.split(GAP).length !== 2) out.push(`the clue for "${word}" needs one gap`);
    if (!clue && !pictures && !line && !cover) out.push(`"${word}" needs a clue or a picture`);
    if (tricky && tricky.replace(/[[\]]/g, "") !== word) out.push(`"${tricky}" isn't "${word}"`);
    if (tricky && !cover) out.push(`"${tricky}" would give the spelling away`);
  }
  for (const w of Object.keys(sent)) {
    if (orders.every((o) => o.word === w)) out.push(`"${w}" is right, so it doesn't need a line for when it is wrong`);
    if (!canWrite(w, keys)) out.push(`"${w}" can't be written with these tiles`);
  }
  for (const [name, w] of Object.entries({ start: spec.start, answer })) {
    if (w.wrote.length !== orders.length) out.push(`the ${name} needs a list for each word`);
    for (const k of w.wrote.flat()) if (!keys.includes(k)) out.push(`the ${name} has a tile that isn't there: ${k}`);
  }
  for (const i of spec.goals.flatMap((g) => g.orders ?? [])) if (i >= orders.length) out.push(`there is no word ${i}`);
  return out;
}

const PICTURES = s.arr(s.str(ICON_NAMES), 1, 4);
export const SPELL_WORK = s.obj({ wrote: s.arr(s.arr(s.text(), 0, 16), 1, 5) });
export const SPELL_GOAL = s.obj({ orders: s.opt(s.arr(s.int(0, 4), 1, 5)), key: s.opt(s.text()) });
export const SPELL_PROPS = {
  orders: s.arr(s.obj({ word: s.text(), pictures: s.opt(PICTURES), clue: s.opt(s.text()), tricky: s.opt(s.text()), done: s.opt(s.text()) }), 1, 5),
  keys: s.arr(s.text(), 2, 18),
  line: s.opt(s.text()),
  cover: s.opt(s.bool()),
  sent: s.opt(s.record(s.obj({ says: s.text(), pictures: s.opt(PICTURES) }))),
  quiet: s.opt(s.bool()),
};
