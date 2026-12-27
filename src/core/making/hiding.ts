// Hide and seek: somebody and a place to hide, such as a box, a table, three boxes in a row, shelves or a grid. Either Pip says
// where, and the child puts them there, or the child says where, and Pip goes and looks. Each clue has its own turn.
import { type IconName, ICON_NAMES } from "../content/icon-names";
import { s } from "../schema";

interface Spot {
  /** The words that are true of this spot. The first is said. */
  words: string[];
}
const spot = (...words: string[]): Spot => ({ words });
const ROWS = ["top", "middle", "bottom"];
const ORDER = ["first", "second", "third"];
export const PLACES = {
  box: { front: spot("in front of the box", "outside the box"), behind: spot("behind the box", "outside the box"), inside: spot("inside the box"), above: spot("above the box", "outside the box"), left: spot("next to the box", "outside the box"), right: spot("next to the box", "outside the box") },
  table: { above: spot("above the table"), below: spot("below the table"), left: spot("next to the table"), right: spot("next to the table") },
  row: { left: spot("on the left"), middle: spot("in the middle"), right: spot("on the right") },
  shelves: { top: spot("at the top"), middle: spot("in the middle"), bottom: spot("at the bottom") },
  grid: Object.fromEntries(ROWS.flatMap((row, r) => ORDER.map((nth, c) => [`${r}${c}`, spot(`in the ${row} row, ${nth} square`)]))) as Record<string, Spot>,
} satisfies Record<string, Record<string, Spot>>;
export type PlaceName = keyof typeof PLACES;
export const spotsOf = (place: PlaceName): Record<string, Spot> => PLACES[place];

export interface HideProps {
  place: PlaceName;
  who: { icon: IconName; name: string };
  /** `put`: Pip says where, and the child taps the spot. `tell`: the child sees where, and says it. */
  by: "put" | "tell";
  /** One for each turn. `put`: words, such as "behind the box". `tell`: a spot, such as "behind". */
  clues: string[];
  /** `tell`: what can be said. */
  words?: string[];
}
export interface HideWork {
  /** Every spot that was tapped, or everything that was said. */
  did: string[];
}
export interface HideGoal {
  /** This many clues are done; `true` for all of them. */
  done: true | number;
  key?: string;
}
/** Whether a spot (`put`) or words (`tell`) are right for a clue. */
const right = ({ place, by }: HideProps, clue: string, did: string) => (by === "put" ? spotsOf(place)[did]?.words.includes(clue) : spotsOf(place)[clue]?.words.includes(did));
export function hideNow(spec: HideProps, { did }: HideWork): { turn: number; note: string; ok?: boolean; last?: string } {
  let turn = 0;
  let ok: boolean | undefined;
  for (const d of did) {
    ok = turn < spec.clues.length && right(spec, spec.clues[turn], d);
    if (ok) turn++;
  }
  const last = did.at(-1);
  if (last === undefined) return { turn, note: "" };
  const where = spec.by === "put" ? spotsOf(spec.place)[last].words[0] : last;
  const said = where[0].toUpperCase() + where.slice(1);
  return { turn, ok, last, note: ok ? `Yes! ${said}.${spec.by === "tell" && turn < spec.clues.length ? ` And where now?` : ""}` : spec.by === "put" ? `Oh! That's ${where}.` : `${said}? Nobody's there!` };
}
export const hideIs = (work: HideWork, g: HideGoal, spec: HideProps) => hideNow(spec, work).turn >= (g.done === true ? spec.clues.length : g.done);
export function hideProblems(spec: HideProps & { start: HideWork; goals: HideGoal[] }, answer: HideWork): string[] {
  const out: string[] = [];
  const { place, by, clues, words = [] } = spec;
  const spots = spotsOf(place);
  const said = Object.values(spots).flatMap((x) => x.words);
  for (const c of clues) if (by === "put" ? !said.includes(c) : !(c in spots)) out.push(`there is no "${c}" with the ${place}`);
  for (const w of words) if (!said.includes(w)) out.push(`nobody can be "${w}" with the ${place}`);
  if (by === "tell") for (const c of clues) if (spots[c] && !words.some((w) => spots[c].words.includes(w))) out.push(`nothing in \`words\` is true of "${c}"`);
  if (by === "tell" && words.length < 2) out.push("there is only one thing to say");
  for (const d of [...spec.start.did, ...answer.did]) if (by === "put" ? !(d in spots) : !words.includes(d)) out.push(`"${d}" can't be done`);
  return out;
}
export const HIDE_WORK = s.obj({ did: s.arr(s.text(), 0, 40) });
export const HIDE_GOAL = s.obj({ done: s.union(s.lit(true), s.int(1, 6)), key: s.opt(s.text()) });
export const HIDE_PROPS = {
  place: s.str(Object.keys(PLACES) as PlaceName[]),
  who: s.obj({ icon: s.str(ICON_NAMES), name: s.text() }),
  by: s.str(["put", "tell"]),
  clues: s.arr(s.text(), 1, 6),
  words: s.opt(s.arr(s.text(), 2, 6)),
};
