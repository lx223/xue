// Homes for words: move each word to where it belongs, and see what it means there. One set of rules, three looks:
//   ladder  weak words at the bottom, strong ones at the top. One word on each rung
//   boxes   a box for each meaning, group or kind. A word that belongs in none of them stays out
//   links   a row for each pair: hot, and its opposite. One word in each row
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

export const HOME_LOOKS = ["ladder", "boxes", "links"] as const;
export interface HomeWord {
  text: string;
  picture?: IconName;
  /** The homes where it belongs, counted from 0: on a ladder, 0 is the bottom rung. `[]`: it belongs in none of them. */
  at: number[];
  /** What it means there: heard and seen once it is home. On a ladder, wherever it is put. */
  says?: string;
  pictures?: IconName[];
  /** What goes wrong if it is put in another home. */
  no?: string;
}
export interface HomesProps {
  look: (typeof HOME_LOOKS)[number];
  title?: string;
  /** Not needed for a ladder, which has a rung for each word. */
  homes?: { name: string; picture?: IconName }[];
  words: HomeWord[];
  /** What the bottom and the top of a ladder mean: "a little wet", "very wet". */
  ends?: string[];
  /** What the words in a row are to each other: "is the opposite of". */
  tie?: string;
  /** For questions: nothing says whether a word is home. */
  quiet?: boolean;
}
export interface HomesWork {
  /** The home that each word is in, in the order of `words`. -1 is in none of them. */
  in: number[];
}
export interface HomesGoal {
  /** These words are where they belong, counted from 0. Without it, all of them. */
  words?: number[];
  key?: string;
}

export const homeCount = ({ look, homes, words }: HomesProps) => (look === "ladder" ? words.length : (homes?.length ?? 0));
export const belongs = (w: HomeWord, home: number) => (w.at.length ? w.at.includes(home) : home === -1);
/** Puts a word in a home, or takes it out (-1). If there is only room for one, the two change places. */
export function putHome(spec: HomesProps, work: HomesWork, word: number, home: number): HomesWork {
  const from = work.in[word];
  const there = spec.look === "boxes" || home < 0 ? -1 : work.in.indexOf(home);
  return { in: work.in.map((h, i) => (i === word ? home : i === there ? from : h)) };
}
export const homesAre = (work: HomesWork, g: HomesGoal, { words }: HomesProps) => (g.words ?? words.map((_, i) => i)).every((i) => belongs(words[i], work.in[i]));

export function homesProblems(spec: HomesProps & { start: HomesWork; goals: HomesGoal[] }, answer: HomesWork): string[] {
  const out: string[] = [];
  const { words, look } = spec;
  const homes = homeCount(spec);
  if (new Set(words.map((w) => w.text)).size < words.length) out.push("the same word is there twice");
  if (look !== "ladder" && homes < 2) out.push("there have to be two homes or more");
  if (look === "ladder" && spec.ends?.length !== 2) out.push("a ladder needs two ends");
  for (const w of words) for (const h of w.at) if (h >= homes) out.push(`"${w.text}": there is no home ${h}`);
  if (look === "ladder") for (const w of words) if (!w.at.length) out.push(`"${w.text}" needs a rung`);
  if (!words.some((w) => w.at.length)) out.push("no word has a home");
  for (const [name, w] of Object.entries({ start: spec.start, answer })) {
    if (w.in.length !== words.length) out.push(`the ${name} needs a home, or -1, for each word`);
    const taken = w.in.filter((h) => h >= 0);
    if (taken.some((h) => h >= homes)) out.push(`the ${name} uses a home that isn't there`);
    if (look !== "boxes" && new Set(taken).size < taken.length) out.push(`the ${name} has two words in one place`);
  }
  for (const i of spec.goals.flatMap((g) => g.words ?? [])) if (i >= words.length) out.push(`there is no word ${i}`);
  return out;
}

const PICTURE = s.str(ICON_NAMES);
export const HOMES_WORK = s.obj({ in: s.arr(s.int(-1, 7), 2, 8) });
export const HOMES_GOAL = s.obj({ words: s.opt(s.arr(s.int(0, 7), 1, 8)), key: s.opt(s.text()) });
export const HOMES_PROPS = {
  look: s.str(HOME_LOOKS),
  title: s.opt(s.text()),
  homes: s.opt(s.arr(s.obj({ name: s.text(), picture: s.opt(PICTURE) }), 2, 6)),
  words: s.arr(
    s.obj({ text: s.text(), picture: s.opt(PICTURE), at: s.arr(s.int(0, 7), 0, 4), says: s.opt(s.text()), pictures: s.opt(s.arr(PICTURE, 1, 5)), no: s.opt(s.text()) }),
    2,
    8,
  ),
  ends: s.opt(s.arr(s.text(), 2, 2)),
  tie: s.opt(s.text()),
  quiet: s.opt(s.bool()),
};
