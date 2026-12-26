// Mending a sentence: a child picks a word, then gives it a capital, puts a mark on it, or opens it up to put a gap or an
// apostrophe between its letters. Only capitals, marks and spaces ever change. The letters stay as they were.
import { s } from "../schema";

export const STOPS = [".", "?", "!", ",", ";", ":"] as const;
export type Stop = (typeof STOPS)[number];
/** `gap` and `'` go between the letters of a word. `close` joins a word to the next one, and `-` does it with a hyphen. `unhyphen` takes a word's last hyphen out. */
export const PEN = ["capital", ...STOPS, "“", "”", "(", ")", "–", "-", "'", "gap", "close", "unhyphen"] as const;
export type Pen = (typeof PEN)[number];
export const PEN_NAMES: Record<Pen, string> = {
  capital: "capital letter", ".": "full stop", "?": "question mark", "!": "exclamation mark", ",": "comma", ";": "semi-colon", ":": "colon", "“": "open speech marks", "”": "close speech marks",
  "(": "open bracket", ")": "close bracket", "–": "dash", "-": "hyphen", "'": "apostrophe", gap: "put in a gap", close: "close the gap", unhyphen: "take out the hyphen",
};

export interface SentenceWork {
  text: string;
}

/** A word and the marks on it. A dash after a word belongs to that word. */
interface Word {
  open: string;
  core: string;
  stop: string;
  close: string;
  dash: boolean;
}
const isStop = (x: string): x is Stop => (STOPS as readonly string[]).includes(x);

export function wordsOf(text: string): Word[] {
  const out: Word[] = [];
  for (const t of text.split(" ").filter(Boolean)) {
    if (t === "–" && out.length) {
      out.at(-1)!.dash = true;
      continue;
    }
    const [, open, core, end] = /^([“(]*)(.*?)([.?!,;:”)]*)$/.exec(t)!;
    out.push({ open, core, stop: [...end].find(isStop) ?? "", close: [...end].filter((c) => !isStop(c)).join(""), dash: false });
  }
  return out;
}
/** Inside speech marks the stop comes first (“Hello,” said Pip); after a bracket it comes last. */
export const wordText = ({ open, core, stop, close, dash }: Word): string => open + core + (close.includes("”") ? stop + close : close + stop) + (dash ? " –" : "");
const write = (words: Word[]): SentenceWork => ({ text: words.map(wordText).join(" ") });
const change = (w: SentenceWork, i: number, by: (x: Word) => Partial<Word>): SentenceWork => write(wordsOf(w.text).map((x, j) => (j === i ? { ...x, ...by(x) } : x)));

const swapCase = (c: string) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase());
const toggle = (marks: string, mark: string) => (marks.includes(mark) ? marks.replace(mark, "") : marks + mark);

/** Use a pen on a word: the same pen again takes the mark off. */
export function mark(w: SentenceWork, i: number, pen: Exclude<Pen, "gap" | "'">): SentenceWork {
  const words = wordsOf(w.text);
  const [a, b] = [words[i], words[i + 1]];
  if (pen === "unhyphen") {
    const at = a.core.lastIndexOf("-");
    if (at < 0) return w;
    return write([...words.slice(0, i), { ...a, core: a.core.slice(0, at), stop: "", close: "", dash: false }, { ...a, open: "", core: a.core.slice(at + 1) }, ...words.slice(i + 1)]);
  }
  if (pen === "close" || pen === "-") {
    if (!b) return w;
    return write([...words.slice(0, i), { ...b, open: a.open, core: a.core + (pen === "-" ? "-" : "") + b.core }, ...words.slice(i + 2)]);
  }
  return change(w, i, (x) =>
    pen === "capital" ? { core: x.core.replace(/[a-z]/i, swapCase) } : isStop(pen) ? { stop: x.stop === pen ? "" : pen } : pen === "–" ? { dash: !x.dash } : pen === "“" || pen === "(" ? { open: toggle(x.open, pen) } : { close: toggle(x.close, pen) },
  );
}
/** Put a gap or an apostrophe into a word, before its letter number `at`. */
export const putInside = (w: SentenceWork, i: number, at: number, what: " " | "'"): SentenceWork => change(w, i, ({ core }) => ({ core: core.slice(0, at) + what + core.slice(at) }));
export const takeApostrophe = (w: SentenceWork, i: number): SentenceWork => change(w, i, ({ core }) => ({ core: core.replace("'", "") }));

/** The letters alone: two sentences with the same letters differ only in what a child can change. */
export const lettersOf = (text: string) => text.toLowerCase().replace(/[^a-z0-9£]/g, "");

/**
 * One thing the sentence must be. `text`: any one of these. `capitals`: every one of these words has a capital, wherever it
 * is. `small`: none of these has. `ends`: the last word has this mark. `on`: a mark after or before a word. `word`: it has
 * this word, written just so. `words`: it has this many words.
 */
export interface SentenceGoal {
  text?: string[];
  capitals?: string[];
  small?: string[];
  ends?: string;
  on?: { word: string; mark: string }[];
  word?: string;
  words?: number;
  key?: string;
}

const list = s.opt(s.arr(s.text(), 1));
export const SENTENCE_WORK = s.obj({ text: s.text() });
export const SENTENCE_GOAL = s.obj({
  text: list,
  capitals: list,
  small: list,
  ends: s.opt(s.str(STOPS)),
  on: s.opt(s.arr(s.obj({ word: s.text(), mark: s.str(PEN) }), 1)),
  word: s.opt(s.text()),
  words: s.opt(s.int(1, 40)),
  key: s.opt(s.text()),
});

export function sentenceIs({ text }: SentenceWork, g: SentenceGoal): boolean {
  const words = wordsOf(text);
  const all = (word: string) => words.filter((x) => x.core.toLowerCase() === word.toLowerCase());
  const has = (x: Word, m: string) => x.stop === m || x.open.includes(m) || x.close.includes(m) || (m === "–" && x.dash) || (m === "capital" && /^[A-Z]/.test(x.core));
  if (g.text && !g.text.includes(text)) return false;
  if (g.capitals?.some((c) => !all(c).length || all(c).some((x) => !has(x, "capital")))) return false;
  if (g.small?.some((c) => all(c).some((x) => has(x, "capital")))) return false;
  if (g.ends && words.at(-1)?.stop !== g.ends) return false;
  if (g.on?.some(({ word, mark: m }) => !all(word).some((x) => has(x, m)))) return false;
  if (g.word && !words.some((x) => x.core === g.word)) return false;
  return g.words === undefined || words.length === g.words;
}
