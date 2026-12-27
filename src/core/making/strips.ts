// Cut and stick: strips of writing to stick on a page, in an order that makes sense. One set of rules, three looks:
//   page    one sheet of writing: a story, a paragraph, steps
//   letter  the same, on writing paper: the address and the goodbye have their own side
//   shelf   words in alphabetical order. The words themselves say what is right, so a lesson needn't
// With two or more sheets, each has a name, and a strip belongs on one of them: facts under headings, or words between a
// dictionary's guide words.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

export const STRIP_LOOKS = ["page", "letter", "shelf"] as const;
export interface Strip {
  text: string;
  /** What is seen when it is read out. */
  pictures?: IconName[];
  /** The sheet where it belongs, counted from 0, which it is without this. -1: it belongs on none of them. */
  on?: number;
  /** The strips that must come before it, counted from 0. */
  after?: number[];
  /** What the reader wonders if they don't: "Who is he?" */
  why?: string;
  /** What is wrong with it on another sheet, or on any if it belongs on none. */
  no?: string;
  /** On a letter: it is on the right. */
  right?: boolean;
}
export interface StripsProps {
  look: (typeof STRIP_LOOKS)[number];
  title?: string;
  /** `guides`: the first and the last word on that page of a dictionary. */
  sheets?: { name: string; picture?: IconName; guides?: string[] }[];
  strips: Strip[];
  /** For questions: nothing says what is wrong. */
  quiet?: boolean;
}
export interface StripsWork {
  /** The strips on each sheet, from the top. The others are still on the table. */
  on: number[][];
}
export interface StripsGoal {
  /** These strips are where they belong, counted from 0. Without it, all of them. */
  strips?: number[];
  key?: string;
}
/** What the reader stumbles over: a strip, and what is wrong with it. */
export interface Trouble {
  strip: number;
  says: string;
}

const AZ = new Intl.Collator("en", { sensitivity: "base", ignorePunctuation: true });
export const inOrder = (a: string, b: string) => AZ.compare(a, b);
export const sheetCount = ({ sheets }: StripsProps) => sheets?.length ?? 1;
/** The sheet where a strip belongs. Guide words say it by themselves. */
export function sheetOf({ sheets, strips }: StripsProps, i: number): number {
  const { on, text } = strips[i];
  if (on === undefined && sheets?.some((p) => p.guides)) return sheets.findIndex(({ guides: g }) => g && inOrder(g[0], text) <= 0 && inOrder(text, g[1]) <= 0);
  return on ?? 0;
}
/** How many letters two words share at the start: the next one decides their order. */
export function sharedLetters(a: string, b: string): number {
  let n = 0;
  while (n < a.length && a[n].toLowerCase() === b[n]?.toLowerCase()) n++;
  return n;
}
/** Why one word comes before another in a dictionary, in words that can be said. */
export function whyFirst(first: string, second: string): string {
  const n = sharedLetters(first, second);
  const letter = (w: string) => w[n].toUpperCase();
  if (n === first.length) return `They match until "${first}" stops. The shorter one goes first.`;
  if (!n) return `${letter(first)} comes before ${letter(second)}, so "${first}" goes before "${second}".`;
  const same = [...first.slice(0, n).toUpperCase()].join(", ");
  return `Both start with ${same}. Then ${letter(first)} comes before ${letter(second)}, so "${first}" goes first.`;
}

/** Sticks a strip on a sheet at a place (without one, at the end), or takes it off (sheet -1). */
export function stick(work: StripsWork, strip: number, sheet: number, place?: number): StripsWork {
  const on = work.on.map((p) => p.filter((i) => i !== strip));
  if (sheet >= 0) on[sheet].splice(place ?? on[sheet].length, 0, strip);
  return { on };
}
const orderMatters = (spec: StripsProps) => spec.look !== "shelf" || !spec.sheets?.some((p) => p.guides);

/** What is wrong with a strip where it is now. */
export function troubleWith(spec: StripsProps, work: StripsWork, i: number): string | undefined {
  const { strips, sheets, look } = spec;
  const home = sheetOf(spec, i);
  const sheet = work.on.findIndex((p) => p.includes(i));
  const { text, no, why, after = [] } = strips[i];
  if (sheet < 0) return undefined;
  if (sheet !== home) {
    const g = sheets?.[sheet].guides;
    if (g && !no) return inOrder(text, g[0]) < 0 ? `"${text}" comes before "${g[0]}", the first word on this page. Turn back!` : `"${text}" comes after "${g[1]}", the last word on this page. Turn on!`;
    return no ?? "That doesn't belong here.";
  }
  if (!orderMatters(spec)) return undefined;
  const place = work.on[sheet].indexOf(i);
  if (look === "shelf") {
    const above = work.on[sheet][place - 1];
    return above !== undefined && inOrder(strips[above].text, text) > 0 ? whyFirst(text, strips[above].text) : undefined;
  }
  const read = work.on.flatMap((p, n) => (n < sheet ? p : n === sheet ? p.slice(0, place) : []));
  // what it needs is further down. If it isn't on the page at all, the reader only knows that something is missing
  return after.some((a) => !read.includes(a) && work.on.flat().includes(a)) ? (why ?? "Something has to come before this.") : undefined;
}
/** The first thing a reader stumbles over, from the top. */
export function firstTrouble(spec: StripsProps, work: StripsWork): Trouble | undefined {
  for (const strip of work.on.flat()) {
    const says = troubleWith(spec, work, strip);
    if (says) return { strip, says };
  }
  return undefined;
}
/** Strips that belong on a sheet and are still on the table. */
export const missing = (spec: StripsProps, work: StripsWork) => spec.strips.map((_, i) => i).filter((i) => sheetOf(spec, i) >= 0 && !work.on.flat().includes(i));

export function stripsAre(work: StripsWork, g: StripsGoal, spec: StripsProps): boolean {
  const out = missing(spec, work);
  return (g.strips ?? spec.strips.map((_, i) => i)).every((i) => !out.includes(i) && !troubleWith(spec, work, i));
}

export function stripsProblems(spec: StripsProps & { start: StripsWork; goals: StripsGoal[] }, answer: StripsWork): string[] {
  const out: string[] = [];
  const { strips, look, sheets } = spec;
  const count = sheetCount(spec);
  if (new Set(strips.map((x) => x.text)).size < strips.length) out.push("the same strip is there twice");
  if (sheets?.length === 1) out.push("one sheet needs no name");
  for (const [i, x] of strips.entries()) {
    if ((x.on ?? 0) >= count) out.push(`"${x.text}": there is no sheet ${x.on}`);
    if (x.after?.some((a) => a >= strips.length || a === i)) out.push(`"${x.text}" comes after a strip that isn't there`);
    if (x.after && !x.why && !spec.quiet) out.push(`"${x.text}" needs a why`);
    if (x.on === -1 && !x.no && !spec.quiet) out.push(`"${x.text}" needs a no`);
    if (look === "shelf" && x.after) out.push(`"${x.text}": a shelf is in alphabetical order by itself`);
  }
  for (const g of sheets?.flatMap((p) => (p.guides ? [p.guides] : [])) ?? []) if (inOrder(g[0], g[1]) >= 0) out.push(`the guide words ${g.join(" and ")} are the wrong way round`);
  for (const [name, w] of Object.entries({ start: spec.start, answer })) {
    const all = w.on.flat();
    if (w.on.length !== count) out.push(`the ${name} needs a list for each sheet`);
    if (all.some((i) => i >= strips.length)) out.push(`the ${name} has a strip that isn't there`);
    if (new Set(all).size < all.length) out.push(`the ${name} has a strip in two places`);
  }
  for (const i of spec.goals.flatMap((g) => g.strips ?? [])) if (i >= strips.length) out.push(`there is no strip ${i}`);
  return out;
}

const PICTURE = s.str(ICON_NAMES);
const STRIP = s.int(0, 7);
export const STRIPS_WORK = s.obj({ on: s.arr(s.arr(STRIP, 0, 8), 1, 4) });
export const STRIPS_GOAL = s.obj({ strips: s.opt(s.arr(STRIP, 1, 8)), key: s.opt(s.text()) });
export const STRIPS_PROPS = {
  look: s.str(STRIP_LOOKS),
  title: s.opt(s.text()),
  sheets: s.opt(s.arr(s.obj({ name: s.text(), picture: s.opt(PICTURE), guides: s.opt(s.arr(s.text(), 2, 2)) }), 1, 4)),
  strips: s.arr(
    s.obj({ text: s.text(), pictures: s.opt(s.arr(PICTURE, 1, 5)), on: s.opt(s.int(-1, 3)), after: s.opt(s.arr(STRIP, 1, 7)), why: s.opt(s.text()), no: s.opt(s.text()), right: s.opt(s.bool()) }),
    2,
    8,
  ),
  quiet: s.opt(s.bool()),
};
