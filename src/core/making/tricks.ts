// Changing what a photo says: crop it, paint something out, paste something in, or make it brighter, and hear what somebody who sees only
// that photo thinks.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";
import { type Place, PLACES } from "./video";

/** The photo is 200 wide and 100 high. `at` is the middle of the thing. */
export interface Thing {
  id: string;
  name: string;
  icon: IconName;
  at: [across: number, down: number];
  size: number;
}
export const TRICK_TOOLS = ["crop", "light", "paint", "label"] as const;
export type TrickTool = (typeof TRICK_TOOLS)[number];

/** How a changed photo looks. `seen` and `unseen`: ids of things. */
export interface TrickLook {
  seen?: string[];
  unseen?: string[];
  light?: number;
  label?: boolean;
  /** Nothing was painted out or pasted in. */
  honest?: boolean;
}
export type TrickGoal = TrickLook & { key?: string };
export interface TrickProps {
  place: Place;
  things: Thing[];
  /** What can be pasted in. */
  extras?: Thing[];
  tools: TrickTool[];
  /** What somebody thinks who sees only the changed photo: the first that fits. The last one has no `if`. */
  thinks: { if?: TrickLook; says: string }[];
}
export interface TrickWork {
  /** Strips cut off the left and the right, each an eighth of the photo. */
  cut?: number[];
  /** -1 (too dark), 0 (right) or 1 (too bright). */
  light?: number;
  gone?: string[];
  added?: string[];
  /** It says on the photo that it was edited. */
  label?: boolean;
}

export const STRIP = 25;
export const MOST_OFF = 6;
const NO_CUT = [0, 0];
export const stripsOf = (w: TrickWork) => w.cut ?? NO_CUT;
export const cutStrip = (w: TrickWork, side: 0 | 1): TrickWork => {
  const cut = stripsOf(w);
  return cut[0] + cut[1] >= MOST_OFF ? w : { ...w, cut: cut.map((n, i) => (i === side ? n + 1 : n)) };
};
export const relight = (w: TrickWork, by: number): TrickWork => ({ ...w, light: Math.max(-1, Math.min(1, (w.light ?? 0) + by)) });
const flip = (list: string[] = [], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
export const paintOut = (w: TrickWork, id: string): TrickWork => (w.added?.includes(id) ? pasteIn(w, id) : { ...w, gone: flip(w.gone, id) });
export const pasteIn = (w: TrickWork, id: string): TrickWork => ({ ...w, added: flip(w.added, id) });

const inPhoto = (w: TrickWork, x: number) => x > stripsOf(w)[0] * STRIP && x < 200 - stripsOf(w)[1] * STRIP;
/** What is in the changed photo, before it is cropped. */
export const thingsIn = (spec: TrickProps, w: TrickWork): Thing[] => [...spec.things.filter((t) => !w.gone?.includes(t.id)), ...(spec.extras ?? []).filter((t) => w.added?.includes(t.id))];

export function trickIs(w: TrickWork, g: TrickLook, spec: TrickProps): boolean {
  const seen = thingsIn(spec, w).filter((t) => inPhoto(w, t.at[0])).map((t) => t.id);
  if (g.seen?.some((id) => !seen.includes(id)) || g.unseen?.some((id) => seen.includes(id))) return false;
  if (g.light !== undefined && (w.light ?? 0) !== g.light) return false;
  if (g.label !== undefined && !!w.label !== g.label) return false;
  return g.honest === undefined || !(w.gone?.length || w.added?.length) === g.honest;
}
export const thinksNow = (spec: TrickProps, w: TrickWork) => spec.thinks.find((t) => !t.if || trickIs(w, t.if, spec))!.says;

/** What is wrong with a photo in a lesson. */
export function trickProblems(spec: TrickProps & { start: TrickWork; goals: TrickGoal[] }, answer: TrickWork): string[] {
  const out: string[] = [];
  const things = [...spec.things, ...(spec.extras ?? [])];
  const known = (ids: string[], id: string) => ids.includes(id) || out.push(`there is no "${id}" to use there`);
  const all = things.map((t) => t.id);
  if (new Set(all).size < all.length) out.push("two things have the same id");
  for (const g of [...spec.goals, ...spec.thinks.flatMap((t) => t.if ?? [])]) [...(g.seen ?? []), ...(g.unseen ?? [])].forEach((id) => known(all, id));
  for (const id of answer.gone ?? []) known(spec.things.map((t) => t.id), id);
  for (const id of answer.added ?? []) known((spec.extras ?? []).map((t) => t.id), id);
  if (spec.thinks.at(-1)?.if) out.push("the last of `thinks` must have no `if`");
  const uses: [TrickTool, boolean][] = [
    ["crop", stripsOf(answer).join() !== stripsOf(spec.start).join()],
    ["light", (answer.light ?? 0) !== (spec.start.light ?? 0)],
    ["paint", (answer.gone ?? []).join() !== (spec.start.gone ?? []).join()],
    ["label", !!answer.label !== !!spec.start.label],
  ];
  for (const [tool, used] of uses) if (used && !spec.tools.includes(tool)) out.push(`the answer needs the tool "${tool}"`);
  const edges = [stripsOf(answer)[0] * STRIP, 200 - stripsOf(answer)[1] * STRIP].filter((x) => x > 0 && x < 200);
  for (const t of thingsIn(spec, answer)) if (edges.some((x) => Math.abs(x - t.at[0]) < t.size * 0.4)) out.push(`the answer cuts through "${t.id}"`);
  return out;
}

const ID = s.text();
const IDS = s.opt(s.arr(ID, 1, 9));
const flag = s.opt(s.bool());
const LOOK = { seen: IDS, unseen: IDS, light: s.opt(s.int(-1, 1)), label: flag, honest: flag };
const THINGS = s.arr(s.obj({ id: ID, name: s.text(), icon: s.str(ICON_NAMES), at: s.tuple(s.num({ min: 0, max: 200 }), s.num({ min: 0, max: 100 })), size: s.num({ min: 8, max: 90 }) }), 1, 9);
export const TRICK_WORK = s.obj({ cut: s.opt(s.arr(s.int(0, MOST_OFF), 2, 2)), light: LOOK.light, gone: s.opt(s.arr(ID, 0, 9)), added: s.opt(s.arr(ID, 0, 9)), label: flag });
export const TRICK_GOAL = s.obj({ ...LOOK, key: s.opt(s.text()) });
export const TRICK_PROPS = { place: s.str(PLACES), things: THINGS, extras: s.opt(THINGS), tools: s.arr(s.str(TRICK_TOOLS), 0, 4), thinks: s.arr(s.obj({ if: s.opt(s.obj(LOOK)), says: s.text() }), 1, 6) };
