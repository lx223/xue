// A pretend screen: a chat, a game or a web page where a child can try what they would do, see what happens, go back and
// choose again. Nothing on it is real. Every choice and all that follows from it is written in the lesson.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import type { ScreenRow } from "../content/types";
import { s } from "../schema";

export interface PretendRow extends ScreenRow {
  /** A row with an id can be marked by tapping it, or taken away by an act. */
  id?: string;
  icon?: IconName;
}
/** Something the child can do. */
export interface PretendAct {
  id: string;
  text: string;
  icon?: IconName;
  /** It can be done once all of these acts are done and rows are marked. */
  if?: string[];
  /** It can't be done once one of these is. */
  unless?: string[];
  /** What it puts on the screen, and which rows it takes away. */
  adds?: PretendRow[];
  hides?: string[];
  /** What happens then. */
  says: string;
  pictures?: IconName[];
}
/** What was done, in order, and the marked rows. */
export interface PretendWork {
  did: string[];
  marks?: string[];
}
export interface PretendGoal {
  /** All of these acts are done and rows are marked. */
  did?: string[];
  /** At least one of these is, or at least `least` of them. */
  one?: string[];
  least?: number;
  /** None of these is. */
  without?: string[];
  /** These acts are done in this order. */
  order?: string[];
  /** Exactly these rows are marked. */
  marks?: string[];
  key?: string;
}
export interface PretendProps {
  app: "chat" | "web" | "popup" | "plain";
  title?: string;
  address?: string;
  rows: PretendRow[];
  acts?: PretendAct[];
  /** Tapping a row puts a ring round it, or covers it up. */
  mark?: "ring" | "cover";
}

const has = ({ did, marks = [] }: PretendWork, x: string) => did.includes(x) || marks.includes(x);
export const canDo = (act: PretendAct, work: PretendWork) => !work.did.includes(act.id) && (act.if ?? []).every((x) => has(work, x)) && !act.unless?.some((x) => has(work, x));
/** What the child can do now. */
export const actsNow = (spec: PretendProps, work: PretendWork) => (spec.acts ?? []).filter((a) => canDo(a, work));
/** What is on the screen now. */
export function rowsNow(spec: PretendProps, work: PretendWork): PretendRow[] {
  let rows = spec.rows;
  for (const id of work.did) {
    const act = spec.acts?.find((a) => a.id === id);
    rows = [...rows.filter((r) => !r.id || !act?.hides?.includes(r.id)), ...(act?.adds ?? [])];
  }
  return rows;
}
export const doAct = (work: PretendWork, id: string): PretendWork => ({ ...work, did: [...work.did, id] });
/** Undo the last act. */
export const goBack = (work: PretendWork): PretendWork => ({ ...work, did: work.did.slice(0, -1) });
export function markRow(work: PretendWork, id: string): PretendWork {
  const now = work.marks ?? [];
  return { ...work, marks: now.includes(id) ? now.filter((x) => x !== id) : [...now, id] };
}

export function pretendIs(work: PretendWork, g: PretendGoal): boolean {
  if (g.did?.some((x) => !has(work, x))) return false;
  if (g.one && g.one.filter((x) => has(work, x)).length < (g.least ?? 1)) return false;
  if (g.without?.some((x) => has(work, x))) return false;
  if (g.order && work.did.filter((x) => g.order!.includes(x)).join() !== g.order.join()) return false;
  return !g.marks || [...g.marks].sort().join() === [...(work.marks ?? [])].sort().join();
}

/** What is wrong with a pretend screen in a lesson. */
export function pretendProblems(spec: PretendProps & { goals: PretendGoal[] }, answer: PretendWork): string[] {
  const out: string[] = [];
  const acts = spec.acts ?? [];
  const rows = [...spec.rows, ...acts.flatMap((a) => a.adds ?? [])].flatMap((r) => r.id ?? []);
  const ids = [...rows, ...acts.map((a) => a.id)];
  if (new Set(ids).size < ids.length) out.push("two rows or acts have the same id");
  if (!acts.length && !spec.mark) out.push("there is nothing to do: it needs acts, or a way to mark rows");
  const uses = [...acts.flatMap((a) => [a.if, a.unless, a.hides]), ...spec.goals.flatMap((g) => [g.did, g.one, g.without, g.order, g.marks])].flatMap((x) => x ?? []);
  for (const x of new Set(uses)) if (!ids.includes(x)) out.push(`there is no row or act "${x}"`);
  if (answer.marks?.length && !spec.mark) out.push("the answer marks a row, but this screen has no `mark`");
  for (const x of answer.marks ?? []) if (!rows.includes(x)) out.push(`the answer marks "${x}", which isn't a row`);
  answer.did.forEach((id, i) => {
    const act = acts.find((a) => a.id === id);
    if (!act || !canDo(act, { ...answer, did: answer.did.slice(0, i) })) out.push(`the answer does "${id}", which can't be done then`);
  });
  return out;
}

const IDS = s.arr(s.text(), 1, 8);
export const PRETEND_WORK = s.obj({ did: s.arr(s.text(), 0, 10), marks: s.opt(s.arr(s.text(), 0, 8)) });
export const PRETEND_GOAL = s.obj({ did: s.opt(IDS), one: s.opt(IDS), least: s.opt(s.int(1, 8)), without: s.opt(IDS), order: s.opt(IDS), marks: s.opt(IDS), key: s.opt(s.text()) });
const ICON = s.str(ICON_NAMES);
const ROW = s.obj({ id: s.opt(s.text()), t: s.text(), as: s.opt(s.str(["heading", "text", "small", "button", "link", "input", "result", "ad", "me", "them", "image"])), from: s.opt(s.text()), sub: s.opt(s.text()), icon: s.opt(ICON) });
export const PRETEND_PROPS = {
  app: s.str(["chat", "web", "popup", "plain"]),
  title: s.opt(s.text()),
  address: s.opt(s.text()),
  rows: s.arr(ROW, 1, 7),
  acts: s.opt(
    s.arr(s.obj({ id: s.text(), text: s.text(), icon: s.opt(ICON), if: s.opt(IDS), unless: s.opt(IDS), adds: s.opt(s.arr(ROW, 1, 3)), hides: s.opt(IDS), says: s.text(), pictures: s.opt(s.arr(ICON, 1, 4)) }), 1, 8),
  ),
  mark: s.opt(s.str(["ring", "cover"])),
};
