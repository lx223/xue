// Being a reading detective: mark the words in a passage that show something, and see what each clue tells. With enough
// clues, choose which idea fits them all. With more than one pen, each marks its own sort of thing: a cause, or an effect.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { splitText, type TextPiece } from "../content/text";
import { s } from "../schema";

export interface Clue {
  /** The words, just as they stand in the text: a whole sentence, or the words inside one pair of { }. */
  mark: string;
  /** The pen for it. Without it, the first. */
  pen?: string;
  /** What Pip says when it is marked, and the sticker it gets. */
  says?: string;
  picture?: IconName;
}
export interface HuntProps {
  title?: string;
  /** Each sentence can be marked. Words in {these} can be marked by themselves. */
  text: string;
  /** What each pen is for. `cut` crosses words out. */
  pens: { name: string; cut?: boolean }[];
  /** Everything that is right to mark. */
  clues: Clue[];
  /** Things that are easy to mark by mistake, and why they are no use. */
  traps?: { mark: string; says: string }[];
  /** The ideas to choose from when the clues are found. `no`: what in the text doesn't fit it. */
  ideas?: { name: string; picture?: IconName; no?: string }[];
  /** So many clues have to be found before an idea can be chosen. */
  need?: number;
  /** For questions: it doesn't say whether a mark is right. */
  quiet?: boolean;
}
export interface HuntWork {
  /** The pen that each marked piece of the text has. */
  marks: Record<string, string>;
  idea?: string;
}
export interface HuntGoal {
  /** So many right marks, with this pen or with any. */
  found?: number;
  pen?: string;
  /** All of these are marked, with the right pens. */
  marks?: string[];
  /** Nothing is marked that shouldn't be, or with the wrong pen. */
  clean?: boolean;
  idea?: string;
  key?: string;
}

/** The text in pieces: those that can be marked have a number. */
export function huntPieces(text: string): { pieces: TextPiece[]; units: string[] } {
  const pieces: TextPiece[] = [];
  const units: string[] = [];
  const add = (t: string, markable: boolean) => {
    if (markable && /[a-z0-9]/i.test(t)) {
      pieces.push({ text: t, unit: units.length });
      units.push(t);
    } else if (t) pieces.push({ text: t });
  };
  for (const [i, part] of text.split(/[{}]/).entries()) {
    if (i % 2) {
      add(part, true);
      continue;
    }
    const [lead] = /^[\s.,;:!?…]*/.exec(part)!; // the comma after a marked word belongs to neither side
    add(lead, false);
    for (const p of splitText(part.slice(lead.length), "sentence").pieces) add(p.text, p.unit !== undefined);
  }
  return { pieces, units };
}
const penFor = ({ pens }: HuntProps, clue: Clue) => clue.pen ?? pens[0].name;
export const clueAt = ({ clues }: HuntProps, unit: string) => clues.find((c) => c.mark === unit);
/** Whether this piece should be marked with the pen it has. */
export function isRight(spec: HuntProps, { marks }: HuntWork, unit: string): boolean {
  const clue = clueAt(spec, unit);
  return !!clue && marks[unit] === penFor(spec, clue);
}
export const cluesFound = (spec: HuntProps, work: HuntWork) => spec.clues.filter((c) => isRight(spec, work, c.mark));
/** Mark a piece, change its pen, or rub it out by marking it with the same pen again. */
export function markWith(work: HuntWork, unit: string, pen: string): HuntWork {
  const { [unit]: was, ...marks } = work.marks;
  return { ...work, marks: was === pen ? marks : { ...marks, [unit]: pen } };
}
export function huntIs(work: HuntWork, g: HuntGoal, spec: HuntProps): boolean {
  const found = cluesFound(spec, work);
  if (g.found && found.filter((c) => !g.pen || penFor(spec, c) === g.pen).length < g.found) return false;
  if (g.marks?.some((m) => !isRight(spec, work, m))) return false;
  if (g.clean && Object.keys(work.marks).length > found.length) return false;
  return !g.idea || work.idea === g.idea;
}
export function huntProblems(spec: HuntProps & { start: HuntWork; goals: HuntGoal[] }, answer: HuntWork): string[] {
  const out: string[] = [];
  const { units } = huntPieces(spec.text);
  const pens = spec.pens.map((p) => p.name);
  if (new Set(units).size < units.length) out.push("two pieces of the text are the same");
  for (const m of [...spec.clues.map((c) => c.mark), ...(spec.traps ?? []).map((t) => t.mark), ...Object.keys({ ...spec.start.marks, ...answer.marks })])
    if (!units.includes(m)) out.push(`"${m}" isn't a piece of the text`);
  for (const m of spec.goals.flatMap((g) => g.marks ?? [])) if (!clueAt(spec, m)) out.push(`"${m}" isn't one of the clues`);
  for (const t of spec.traps ?? []) if (clueAt(spec, t.mark)) out.push(`"${t.mark}" is a clue and a trap`);
  for (const p of [...spec.clues.map((c) => c.pen), ...spec.goals.map((g) => g.pen), ...Object.values(answer.marks)]) if (p !== undefined && !pens.includes(p)) out.push(`there is no pen "${p}"`);
  if ((spec.need ?? 0) > spec.clues.length) out.push(`it needs ${spec.need} clues, but has ${spec.clues.length}`);
  if (answer.idea && cluesFound(spec, answer).length < (spec.need ?? 0)) out.push("the answer chose an idea without enough clues");
  const right = spec.goals.find((g) => g.idea)?.idea;
  if (!!right !== !!spec.ideas) out.push("ideas need a goal, and the goal needs ideas");
  if (right && !spec.ideas?.some((i) => i.name === right)) out.push(`"${right}" isn't one of the ideas`);
  for (const i of spec.ideas ?? []) if (!spec.quiet && (i.name === right) === !!i.no) out.push(`"${i.name}" should ${i.no ? "not " : ""}say why it's wrong`);
  return out;
}

const PICTURE = s.opt(s.str(ICON_NAMES));
export const HUNT_WORK = s.obj({ marks: s.record(s.text()), idea: s.opt(s.text()) });
export const HUNT_GOAL = s.obj({ found: s.opt(s.int(1, 12)), pen: s.opt(s.text()), marks: s.opt(s.arr(s.text(), 1, 10)), clean: s.opt(s.bool()), idea: s.opt(s.text()), key: s.opt(s.text()) });
export const HUNT_PROPS = {
  title: s.opt(s.text()),
  text: s.text(),
  pens: s.arr(s.obj({ name: s.text(), cut: s.opt(s.bool()) }), 1, 5),
  clues: s.arr(s.obj({ mark: s.text(), pen: s.opt(s.text()), says: s.opt(s.text()), picture: PICTURE }), 1, 12),
  traps: s.opt(s.arr(s.obj({ mark: s.text(), says: s.text() }), 1, 8)),
  ideas: s.opt(s.arr(s.obj({ name: s.text(), picture: PICTURE, no: s.opt(s.text()) }), 2, 6)),
  need: s.opt(s.int(1, 6)),
  quiet: s.opt(s.bool()),
};
