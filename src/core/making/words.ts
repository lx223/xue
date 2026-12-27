// Three tools for looking inside words: a machine that makes words from tiles, scissors that cut a word into its sounds,
// beats or parts, and a squasher that turns "do not" into "don't".
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

// ---------- The word machine: every column has one tile in the window.
export interface MachineWord {
  /** How it is written, when that isn't just the tiles side by side: happy + ness is "happiness". */
  word?: string;
  pictures?: IconName[];
  says?: string;
  /** It isn't a word, or it's spelt wrongly; `says` tells why. */
  wrong?: boolean;
}
export interface MachineProps {
  /** The tiles of each column. A column with one tile can't be changed; `""` is an empty tile. */
  columns: string[][];
  /** Every word the tiles can make, by its tiles side by side. Pip says of all others that he doesn't know them. */
  words: Record<string, MachineWord>;
  /** A sentence with `__` where the word goes. */
  line?: string;
}
export interface MachineWork {
  tiles: string[];
  /** The words made so far, without the one it started with. */
  made: string[];
}
export interface MachineGoal {
  /** The window shows one of these words now. The first is the one to show. */
  word?: string[];
  /** So many different words were made. */
  made?: number;
  /** All of these were made on the way. */
  through?: string[];
  key?: string;
}
/** The word in the window, and what is known about it. */
export function inWindow(spec: MachineProps, { tiles }: Pick<MachineWork, "tiles">): MachineWord & { word: string; known: boolean } {
  const plain = tiles.join("");
  const known = spec.words[plain];
  return { word: plain, ...known, known: !!known };
}
export function roll(spec: MachineProps, work: MachineWork, column: number, tile: string): MachineWork {
  const tiles = work.tiles.map((t, i) => (i === column ? tile : t));
  const { word, known, wrong } = inWindow(spec, { tiles });
  return { tiles, made: known && !wrong && !work.made.includes(word) ? [...work.made, word] : work.made };
}
export function machineIs(work: MachineWork, g: MachineGoal, spec: MachineProps & { start: MachineWork }): boolean {
  const { word } = inWindow(spec, work);
  const first = inWindow(spec, spec.start).word;
  if (g.word && !g.word.includes(word)) return false;
  if (g.through?.some((w) => !work.made.includes(w))) return false;
  return work.made.filter((w) => w !== first).length >= (g.made ?? 0);
}
export function machineProblems(spec: MachineProps & { start: MachineWork; goals: MachineGoal[] }, answer: MachineWork): string[] {
  const out: string[] = [];
  const all = spec.columns.reduce<string[]>((words, tiles) => words.flatMap((w) => tiles.map((t) => w + t)), [""]);
  const real = Object.entries(spec.words).filter(([, w]) => !w.wrong).map(([plain, w]) => w.word ?? plain);
  for (const plain of Object.keys(spec.words)) if (!all.includes(plain)) out.push(`the tiles can't make "${plain}"`);
  for (const [plain, w] of Object.entries(spec.words)) if (w.wrong && !w.says) out.push(`"${plain}" needs to say why it's wrong`);
  for (const [name, { tiles, made }] of Object.entries({ start: spec.start, answer })) {
    if (tiles.length !== spec.columns.length || tiles.some((t, i) => !spec.columns[i].includes(t))) out.push(`the ${name} doesn't have one tile from each column`);
    for (const w of made) if (!real.includes(w)) out.push(`the ${name} made "${w}", which isn't one of the words`);
  }
  if (new Set(answer.made).size < answer.made.length) out.push("the answer made a word twice");
  const { word, known, wrong } = inWindow(spec, answer);
  if (known && !wrong && !answer.made.includes(word)) out.push(`the answer made "${word}" too`);
  for (const w of spec.goals.flatMap((g) => [...(g.word ?? []), ...(g.through ?? [])])) if (!real.includes(w)) out.push(`no tiles make the word "${w}"`);
  if (spec.line && spec.line.split("__").length !== 2) out.push("the line needs one __");
  return out;
}

// ---------- The scissors: a word cut into pieces.
export interface CutProps {
  word: string;
  by: "sounds" | "beats" | "parts";
  /** What some of the pieces mean, or are: shown under a piece once it is cut out. */
  pieces?: Record<string, string>;
  picture?: IconName;
}
export interface CutWork {
  pieces: string[];
}
export interface CutGoal {
  /** It is cut just so: one of these. The first is the one to show. */
  pieces?: string[][];
  /** These pieces are cut out, whatever happened to the rest. */
  has?: string[];
  /** There are so many pieces. */
  count?: number;
  key?: string;
}
/** Where the cuts are: so many letters from the front. */
export const cutsOf = ({ pieces }: CutWork): number[] => pieces.slice(0, -1).map((_, i) => pieces.slice(0, i + 1).join("").length);
/** Cut before this letter, or glue it together again. */
export function snip({ word }: CutProps, work: CutWork, at: number): CutWork {
  const now = cutsOf(work);
  const cuts = [0, ...(now.includes(at) ? now.filter((c) => c !== at) : [...now, at].sort((a, b) => a - b)), word.length];
  return { pieces: cuts.slice(1).map((end, i) => word.slice(cuts[i], end)) };
}
export function cutIs({ pieces }: CutWork, g: CutGoal): boolean {
  if (g.pieces && !g.pieces.some((p) => p.join("|") === pieces.join("|"))) return false;
  if (g.has?.some((p) => !pieces.includes(p))) return false;
  return !g.count || pieces.length === g.count;
}
export function cutProblems(spec: CutProps & { start: CutWork; goals: CutGoal[] }, answer: CutWork): string[] {
  const out: string[] = [];
  for (const p of [spec.start.pieces, answer.pieces, ...spec.goals.flatMap((g) => g.pieces ?? [])]) if (p.join("") !== spec.word) out.push(`${p.join(" + ")} isn't "${spec.word}"`);
  for (const p of [...Object.keys(spec.pieces ?? {}), ...spec.goals.flatMap((g) => g.has ?? [])]) if (!spec.word.includes(p)) out.push(`"${p}" isn't in "${spec.word}"`);
  return out;
}

// ---------- The squasher: letters pop out of two words, and an apostrophe takes their place.
export interface SquashProps {
  /** Two words or more: "do not". */
  words: string;
  /** What it says for some ways of squashing it. */
  means?: Record<string, string>;
}
export interface SquashWork {
  /** The letters that are out, by their places in `words`. */
  out: number[];
}
export interface SquashGoal {
  says?: string[];
  key?: string;
}
/** What is left, piece by piece: letters that are in, and one apostrophe for each run of letters that is out. */
export function squashed({ words }: SquashProps, { out }: SquashWork): { text: string; at: number[] }[] {
  const left: { text: string; at: number[] }[] = [];
  [...words].forEach((c, i) => {
    if (c === " " && out.length) return;
    const last = left.at(-1);
    if (!out.includes(i)) left.push({ text: c, at: [i] });
    else if (last?.text === "'") last.at.push(i);
    else left.push({ text: "'", at: [i] });
  });
  return left;
}
export const squashText = (spec: SquashProps, work: SquashWork) => squashed(spec, work).map((p) => p.text).join("");
/** Pop a letter out, or put it back. */
export const pop = ({ out }: SquashWork, at: number[]): SquashWork => ({ out: (out.includes(at[0]) ? out.filter((i) => !at.includes(i)) : [...out, ...at]).sort((a, b) => a - b) });
export const squashIs = (work: SquashWork, g: SquashGoal, spec: SquashProps) => !g.says || g.says.includes(squashText(spec, work));
export function squashProblems(spec: SquashProps & { start: SquashWork; goals: SquashGoal[] }, answer: SquashWork): string[] {
  const out: string[] = [];
  if (!spec.words.includes(" ")) out.push("there is only one word to squash");
  for (const i of [...spec.start.out, ...answer.out]) if (!/[a-z]/i.test(spec.words[i] ?? "")) out.push(`there is no letter at ${i}`);
  return out;
}

/** Text of a certain shape. */
const like = (shape: RegExp, label: string) => s.custom(label, (v, path) => (typeof v === "string" && shape.test(v) ? [] : [`${path} should be ${label}`]));
const PICTURES = s.arr(s.str(ICON_NAMES), 1, 3);
const TEXTS = (most: number) => s.arr(s.text(), 1, most);
const TILE = like(/^[A-Za-z'-]{0,10}$/, "up to ten letters, or empty");
export const MACHINE_WORK = s.obj({ tiles: s.arr(TILE, 2, 5), made: s.arr(s.text(), 0, 40) });
export const MACHINE_GOAL = s.obj({ word: s.opt(TEXTS(12)), made: s.opt(s.int(1, 12)), through: s.opt(TEXTS(8)), key: s.opt(s.text()) });
export const MACHINE_PROPS = {
  columns: s.arr(s.arr(TILE, 1, 6), 2, 5),
  words: s.record(s.obj({ word: s.opt(s.text()), pictures: s.opt(PICTURES), says: s.opt(s.text()), wrong: s.opt(s.bool()) })),
  line: s.opt(s.text()),
};
export const CUT_WORK = s.obj({ pieces: TEXTS(16) });
export const CUT_GOAL = s.obj({ pieces: s.opt(s.arr(TEXTS(16), 1, 8)), has: s.opt(TEXTS(6)), count: s.opt(s.int(2, 12)), key: s.opt(s.text()) });
export const CUT_PROPS = { word: like(/^[A-Za-z]{2,14}$/, "one word"), by: s.str(["sounds", "beats", "parts"]), pieces: s.opt(s.record(s.text())), picture: s.opt(s.str(ICON_NAMES)) };
export const SQUASH_WORK = s.obj({ out: s.arr(s.int(0, 24), 0, 12) });
export const SQUASH_GOAL = s.obj({ says: s.opt(TEXTS(4)), key: s.opt(s.text()) });
export const SQUASH_PROPS = { words: like(/^[A-Za-z]+( [A-Za-z]+)+$/, "two words or more"), means: s.opt(s.record(s.text())) };
