// A page a child writes and styles in the text editor: lines of words, each word with its own look, and pictures.
// Pure data and pure functions. The editor (src/widgets/kinds/text-editor.tsx) draws it, and the grader marks it by
// what the page has (`unmetGoal`), so any way of getting there is right.
import type { IconName } from "../content/icon-names";

export const SIZES = ["small", "normal", "big", "huge"] as const;
export type Size = (typeof SIZES)[number];
export const INKS = ["black", "red", "orange", "yellow", "green", "blue", "purple"] as const;
export type Ink = (typeof INKS)[number];
export const MARKS = ["bold", "italic", "underline"] as const;
export type Mark = (typeof MARKS)[number];

/** How words look. Anything left out is plain: normal size, black, no marks. */
export interface Look {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  size?: Size;
  colour?: Ink;
}
export interface Word extends Look {
  t: string;
}
export type Line = { words: Word[] } | { picture: IconName };
export type Doc = Line[];

/** How a page is written in a pack: a plain line, a line in one look, a line of differently styled parts, or a picture. */
export type DocRow = string | Word | { words: (string | Word)[] } | { picture: IconName };

export const hasWords = (l: Line): l is { words: Word[] } => "words" in l;

const splitWords = (w: string | Word): Word[] => {
  const { t, ...look } = typeof w === "string" ? { t: w } : w;
  return t.split(/\s+/).filter(Boolean).map((x) => ({ t: x, ...look }));
};

/** The page that `rows` describe, one entry a word. A page read already is returned the same. */
export const readDoc = (rows: readonly DocRow[]): Doc =>
  rows.map((r) => (typeof r === "object" && "picture" in r ? r : { words: typeof r === "object" && "words" in r ? r.words.flatMap(splitWords) : splitWords(r) }));

export const lineText = (l: Line) => (hasWords(l) ? l.words.map((w) => w.t).join(" ") : "");

// ---- editing: every function returns a new page -----------------------------------------------------------

/** A place on the page. A picture is one place, with `word` 0. */
export interface Place {
  line: number;
  word: number;
}

/** Every place in reading order. */
export const places = (doc: Doc): Place[] =>
  doc.flatMap((l, line) => (hasWords(l) ? l.words.map((_, word) => ({ line, word })) : [{ line, word: 0 }]));

const samePlace = (a: Place, b: Place) => a.line === b.line && a.word === b.word;
export const isIn = (at: Place, picked: readonly Place[]) => picked.some((p) => samePlace(p, at));

const mapPicked = (doc: Doc, picked: readonly Place[], f: (w: Word) => Word): Doc =>
  doc.map((l, line) => (hasWords(l) ? { words: l.words.map((w, word) => (isIn({ line, word }, picked) ? f(w) : w)) } : l));

const pickedWords = (doc: Doc, picked: readonly Place[]): Word[] =>
  doc.flatMap((l, line) => (hasWords(l) ? l.words.filter((_, word) => isIn({ line, word }, picked)) : []));

/** True when every picked word has the mark, so that pressing its button takes it off. */
export const allMarked = (doc: Doc, picked: readonly Place[], mark: Mark) => {
  const words = pickedWords(doc, picked);
  return words.length > 0 && words.every((w) => w[mark]);
};

/** Bold, italic and underline work as in any editor: on, unless all of it already is. */
export function toggleMark(doc: Doc, picked: readonly Place[], mark: Mark): Doc {
  const on = !allMarked(doc, picked, mark);
  return mapPicked(doc, picked, (w) => ({ ...w, [mark]: on }));
}

export const setColour = (doc: Doc, picked: readonly Place[], colour: Ink): Doc => mapPicked(doc, picked, (w) => ({ ...w, colour }));

export const resize = (doc: Doc, picked: readonly Place[], by: 1 | -1): Doc =>
  mapPicked(doc, picked, (w) => {
    const at = SIZES.indexOf(w.size ?? "normal") + by;
    return { ...w, size: SIZES[Math.min(SIZES.length - 1, Math.max(0, at))] };
  });

export const makePlain = (doc: Doc, picked: readonly Place[]): Doc => mapPicked(doc, picked, (w) => ({ t: w.t }));

/** Take away the picked words and pictures. A line left with no words goes too. */
export const erase = (doc: Doc, picked: readonly Place[]): Doc =>
  doc.flatMap((l, line): Doc => {
    if (!hasWords(l)) return isIn({ line, word: 0 }, picked) ? [] : [l];
    const words = l.words.filter((_, word) => !isIn({ line, word }, picked));
    return words.length ? [{ words }] : [];
  });

/** Swap a line with the one above (-1) or below (1). The same page if there is none. */
export function moveLine(doc: Doc, line: number, by: 1 | -1): Doc {
  const to = line + by;
  if (!doc[line] || !doc[to]) return doc;
  const next = [...doc];
  [next[line], next[to]] = [next[to], next[line]];
  return next;
}

export const addLine = (doc: Doc, after: number, l: Line): Doc => [...doc.slice(0, after + 1), l, ...doc.slice(after + 1)];

/**
 * Change what a line says. Words that are still there keep their look, and a new word looks like its neighbour, as when
 * typing in the middle of a line. Emptying the line takes it away.
 */
export function retype(doc: Doc, line: number, text: string): Doc {
  const old = doc[line];
  if (!old || !hasWords(old)) return doc;
  const typed = text.split(/\s+/).filter(Boolean);
  if (!typed.length) return doc.filter((_, i) => i !== line);
  const was = old.words;
  let head = 0;
  while (head < Math.min(was.length, typed.length) && was[head].t === typed[head]) head++;
  let tail = 0;
  while (tail < Math.min(was.length, typed.length) - head && was[was.length - 1 - tail].t === typed[typed.length - 1 - tail]) tail++;
  const lookAt = (i: number): Word => {
    if (i >= typed.length - tail) return was[was.length - (typed.length - i)];
    return was[Math.min(i, was.length - 1)] ?? { t: "" };
  };
  const words = typed.map((t, i) => ({ ...lookAt(i), t }));
  return doc.map((l, i) => (i === line ? { words } : l));
}

// ---- marking ----------------------------------------------------------------------------------------------

/**
 * One thing the page must have. `key` names the reaction to give while it is missing.
 * - `words`: they are on the page, one after another on a line. With `look`, they have it; `only`, and no other word does.
 * - `look` alone: some word has it.
 * - `picture`: that picture, or any (`true`).
 * - `top`: the first line with words has these.
 * - `wrote`: at least this many words that the page didn't start with.
 * - `colours`: at most this many colours, black included.
 * - `readable`: no words in an ink that is hard to read on white.
 */
export interface DocGoal {
  words?: string;
  look?: Look;
  only?: boolean;
  picture?: IconName | true;
  top?: string;
  wrote?: number;
  colours?: number;
  readable?: boolean;
  key?: string;
}

const HARD_TO_READ: ReadonlySet<Ink> = new Set(["yellow", "orange"]);

const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const wordsOf = (doc: Doc) => doc.filter(hasWords).flatMap((l) => l.words);
const plainWords = (text: string) => text.split(/\s+/).map(plain).filter(Boolean);

/** Every place in the line where `text` is written. */
function findIn(words: Word[], text: string): Word[][] {
  const want = plainWords(text);
  const said = words.filter((w) => plain(w.t)); // a dash or an emoji on its own isn't a word
  return said.flatMap((_, i) => {
    const run = said.slice(i, i + want.length);
    return run.length === want.length && run.every((w, k) => plain(w.t) === want[k]) ? [run] : [];
  });
}

/** Does a word have this look? A size counts from there on: bigger than big is still big, smaller than small can't be. */
function looks(w: Word, look: Look): boolean {
  if (MARKS.some((m) => look[m] !== undefined && !!w[m] !== look[m])) return false;
  if (look.colour && (w.colour ?? "black") !== look.colour) return false;
  if (!look.size) return true;
  const [has, want] = [SIZES.indexOf(w.size ?? "normal"), SIZES.indexOf(look.size)];
  return want === SIZES.indexOf("normal") ? has === want : want > SIZES.indexOf("normal") ? has >= want : has <= want;
}

export function meets(doc: Doc, goal: DocGoal, start: Doc = []): boolean {
  const all = wordsOf(doc);
  if (goal.words !== undefined) {
    const found = doc.filter(hasWords).flatMap((l) => findIn(l.words, goal.words!));
    const styled = goal.look ? found.filter((run) => run.every((w) => looks(w, goal.look!))) : found;
    if (!styled.length) return false;
    if (goal.only && goal.look && all.some((w) => !styled.some((run) => run.includes(w)) && looks(w, goal.look!))) return false;
  } else if (goal.look && !all.some((w) => looks(w, goal.look!))) return false;
  if (goal.picture !== undefined && !doc.some((l) => !hasWords(l) && (goal.picture === true || l.picture === goal.picture))) return false;
  if (goal.top !== undefined) {
    const first = doc.find(hasWords);
    if (!first || !findIn(first.words, goal.top).length) return false;
  }
  if (goal.wrote !== undefined) {
    const before = new Set(wordsOf(start).map((w) => plain(w.t)));
    if (all.filter((w) => plain(w.t) && !before.has(plain(w.t))).length < goal.wrote) return false;
  }
  if (goal.readable && all.some((w) => HARD_TO_READ.has(w.colour ?? "black"))) return false;
  return goal.colours === undefined || new Set(all.map((w) => w.colour ?? "black")).size <= goal.colours;
}

/** The page with these words given a look, wherever they are: for writing answers in templates. */
export function styleWords(doc: Doc, text: string, look: Look): Doc {
  return doc.map((l) => {
    if (!hasWords(l)) return l;
    const styled = new Set(findIn(l.words, text).flat());
    return { words: l.words.map((w) => (styled.has(w) ? { ...w, ...look } : w)) };
  });
}

/** The first thing the page is still missing, or undefined when it has everything. */
export const unmetGoal = (doc: Doc, goals: readonly DocGoal[], start?: Doc): DocGoal | undefined => goals.find((g) => !meets(doc, g, start));

export const isDoc = (v: unknown): v is DocRow[] =>
  Array.isArray(v) &&
  v.length > 0 &&
  v.every((r) => typeof r === "string" || (typeof r === "object" && r !== null && ("t" in r || "picture" in r || ("words" in r && Array.isArray(r.words)))));
