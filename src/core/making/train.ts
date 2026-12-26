// A sentence train: every truck carries a word or a part of a sentence. Trucks can be moved, taken off and coupled on, and
// the capital, the commas and the end mark move with them, so a child sees that they belong to the place and not the word.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

export interface Truck {
  id: string;
  /** Written as it is in the middle of a sentence. */
  text: string;
  /** What it does in the sentence: who, does, what, idea, opinion… `when`, `where` and `how` get a comma at the front; `join` joins two parts. */
  job?: string;
  /** There is a comma before it, as before but: "It rained, but we played." */
  comma?: boolean;
  /** It can't be moved or taken off. */
  stuck?: boolean;
  pictures?: IconName[];
}
/** The trucks on the train, in order, by id. */
export interface TrainWork {
  trucks: string[];
}
export interface TrainGoal {
  /** The sentence is one of these. The first is the one to show. */
  says?: string[];
  /** The trucks have these jobs, in this order: one of these lists. Any trucks with the jobs will do. */
  jobs?: string[][];
  /** The train starts with one of these jobs or ids. */
  first?: string[];
  /** Every one of these jobs or ids is on the train. */
  has?: string[];
  /** None of these is. */
  without?: string[];
  most?: number;
  least?: number;
  key?: string;
}
export interface TrainMeaning {
  when: Omit<TrainGoal, "key">;
  pictures: IconName[];
  says: string;
}
export interface TrainProps {
  trucks: Truck[];
  /** The sentence is a question when one of these is at the front. */
  asks?: string[];
  end?: "!" | "?";
  /** Show the job of every truck. A name here is shown in place of the job. */
  signs?: Record<string, string>;
  /** What happens in it now; the first that fits. Without one that fits, the trucks' own pictures are shown. */
  means?: TrainMeaning[];
}
const OPENERS = ["when", "where", "how"];

const find = (spec: TrainProps, id: string) => spec.trucks.find((t) => t.id === id)!;
/** What is written on each truck now, with its capital, commas and end mark. */
export function written(spec: TrainProps, { trucks }: TrainWork): string[] {
  const on = trucks.map((id) => find(spec, id));
  const opening = on.findIndex((t) => !OPENERS.includes(t.job ?? "")); // so many openers before the main part
  const end = spec.asks?.includes(trucks[0]) ? "?" : (spec.end ?? ".");
  return on.map((t, i) => {
    const last = i === on.length - 1;
    const comma = !last && (i < opening || on[i + 1].comma || (i === 1 && on[0].job === "join"));
    return (i ? t.text : t.text[0].toUpperCase() + t.text.slice(1)) + (last ? end : comma ? "," : "");
  });
}
export const trainText = (spec: TrainProps, work: TrainWork) => written(spec, work).join(" ");

/** Put a truck from the yard on the train. A joining word goes between the last two parts, in place of the one that was there. */
export function couple(spec: TrainProps, work: TrainWork, id: string, at?: number): TrainWork {
  if (work.trucks.includes(id)) return work;
  const now = [...work.trucks];
  const joins = (x: string) => find(spec, x).job === "join";
  const old = now.findIndex((x) => joins(x) && !find(spec, x).stuck);
  if (at === undefined && joins(id) && old >= 0) now[old] = id;
  else now.splice(at ?? (joins(id) && now.length > 1 ? now.length - 1 : now.length), 0, id);
  return { trucks: now };
}
export const uncouple = (work: TrainWork, id: string): TrainWork => ({ trucks: work.trucks.filter((x) => x !== id) });
/** Move a truck to a place on the train, counted without it. */
export function shunt(work: TrainWork, id: string, at: number): TrainWork {
  const rest = uncouple(work, id).trucks;
  return { trucks: [...rest.slice(0, at), id, ...rest.slice(at)] };
}

export function trainIs(work: TrainWork, g: TrainGoal, spec: TrainProps): boolean {
  const on = work.trucks.map((id) => find(spec, id));
  if (on.some((t) => !t)) return false;
  const is = (t: Truck | undefined, x: string) => t?.id === x || t?.job === x;
  if (g.says && !(on.length && g.says.includes(trainText(spec, work)))) return false;
  if (g.jobs && !g.jobs.some((want) => want.length === on.length && want.every((x, i) => is(on[i], x)))) return false;
  if (g.first && !g.first.some((x) => is(on[0], x))) return false;
  if (g.has?.some((x) => !on.some((t) => is(t, x)))) return false;
  if (g.without?.some((x) => on.some((t) => is(t, x)))) return false;
  return on.length <= (g.most ?? Infinity) && on.length >= (g.least ?? 0);
}

/** What is wrong with a train in a lesson. */
export function trainProblems(spec: TrainProps & { start: TrainWork; goals: TrainGoal[] }, answer: TrainWork): string[] {
  const out: string[] = [];
  const ids = spec.trucks.map((t) => t.id);
  const known = new Set([...ids, ...spec.trucks.map((t) => t.job)]);
  if (new Set(ids).size < ids.length) out.push("two trucks have the same id");
  for (const [name, { trucks }] of Object.entries({ start: spec.start, answer })) {
    if (new Set(trucks).size < trucks.length) out.push(`the ${name} has a truck twice`);
    for (const id of trucks) if (!ids.includes(id)) out.push(`the ${name} has "${id}", which isn't one of the trucks`);
  }
  const stuck = (w: TrainWork) => w.trucks.filter((id) => spec.trucks.find((t) => t.id === id)?.stuck).join();
  if (stuck(spec.start) !== stuck(answer)) out.push("the answer moves a truck that is stuck");
  for (const g of [...spec.goals, ...(spec.means ?? []).map((m) => m.when)])
    for (const x of [...(g.jobs ?? []).flat(), ...(g.first ?? []), ...(g.has ?? []), ...(g.without ?? [])]) if (!known.has(x)) out.push(`no truck is or does "${x}"`);
  for (const x of Object.keys(spec.signs ?? {})) if (!known.has(x)) out.push(`no truck does "${x}"`);
  return out;
}

export const TRAIN_WORK = s.obj({ trucks: s.arr(s.text(), 0, 12) });
const WORDS = s.arr(s.text(), 1, 12);
const WHEN = { says: s.opt(s.arr(s.text(), 1, 24)), jobs: s.opt(s.arr(WORDS, 1, 12)), first: s.opt(WORDS), has: s.opt(WORDS), without: s.opt(WORDS), most: s.opt(s.int(1, 12)), least: s.opt(s.int(1, 12)) };
export const TRAIN_GOAL = s.obj({ ...WHEN, key: s.opt(s.text()) });
const PICTURES = s.arr(s.str(ICON_NAMES), 1, 5);
export const TRAIN_PROPS = {
  trucks: s.arr(s.obj({ id: s.text(), text: s.text(), job: s.opt(s.text()), comma: s.opt(s.bool()), stuck: s.opt(s.bool()), pictures: s.opt(PICTURES) }), 2, 12),
  asks: s.opt(WORDS),
  end: s.opt(s.str(["!", "?"])),
  signs: s.opt(s.record(s.text())),
  means: s.opt(s.arr(s.obj({ when: s.obj(WHEN), pictures: PICTURES, says: s.text() }), 1, 8)),
};
