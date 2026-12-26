// Editing a video: choose clips and put them in order, cut off the seconds where the camera was dropped, add a title and sound.
import { ICON_NAMES, type IconName } from "../content/icon-names";
import { s } from "../schema";

/** Where a photo or a clip was taken. */
export const PLACES = ["park", "pool", "beach", "room", "night"] as const;
export type Place = (typeof PLACES)[number];
export const SHOTS = ["long", "close"] as const;

export interface Clip {
  id: string;
  name: string;
  icon: IconName;
  place: Place;
  /** A long shot shows the whole place, a close-up shows the detail. */
  shot: (typeof SHOTS)[number];
  secs: number;
  /** What is heard. */
  hear?: string;
  /** The seconds at one end where the camera was on the ground. */
  oops?: { at: "start" | "end"; secs: number };
}
export interface Sound {
  id: string;
  text: string;
  icon: IconName;
  /** The words of a voice-over. They are heard, and what the clips sound like isn't. */
  says?: string;
}
export interface VideoProps {
  clips: Clip[];
  /** The plan: what each shot shows. */
  board?: string[];
  titles?: string[];
  sounds?: Sound[];
}

/** A clip in the film. `cut`: how many seconds are cut off its start and its end. */
export interface Piece {
  clip: string;
  cut?: number[];
}
export interface VideoWork {
  film: Piece[];
  title?: string;
  sound?: string;
  /** The film was watched, as it is now. */
  played?: boolean;
}

const NO_CUT = [0, 0];
export const cutOf = (p: Piece) => p.cut ?? NO_CUT;
export const clipOf = (spec: VideoProps, p: Piece) => spec.clips.find((c) => c.id === p.clip)!;
/** The seconds of the clip that are still in the film, and whether the camera is on the ground in them. */
export function secondsOf(spec: VideoProps, p: Piece): { oops: boolean }[] {
  const { secs, oops } = clipOf(spec, p);
  const [start, end] = cutOf(p);
  return Array.from({ length: secs }, (_, i) => ({ oops: !!oops && (oops.at === "start" ? i < oops.secs : i >= secs - oops.secs) })).slice(start, secs - end);
}
export const lengthOf = (spec: VideoProps, w: VideoWork) => w.film.reduce((n, p) => n + secondsOf(spec, p).length, 0);

/** A film that changes has to be watched again. */
const now = ({ played: _, ...w }: VideoWork, film: Piece[]): VideoWork => ({ ...w, film });
export const addClip = (w: VideoWork, clip: string): VideoWork => now(w, [...w.film, { clip }]);
export const dropClip = (w: VideoWork, i: number): VideoWork => now(w, w.film.filter((_, j) => j !== i));
export function moveClip(w: VideoWork, i: number, by: -1 | 1): VideoWork {
  const film = [...w.film];
  [film[i], film[i + by]] = [film[i + by], film[i]];
  return now(w, film);
}
/** Cut a second off one end of a clip. One second always stays. */
export function trimClip(spec: VideoProps, w: VideoWork, i: number, end: 0 | 1): VideoWork {
  if (secondsOf(spec, w.film[i]).length < 2) return w;
  return now(w, w.film.map((p, j) => (j === i ? { ...p, cut: cutOf(p).map((n, k) => (k === end ? n + 1 : n)) } : p)));
}

/**
 * One thing the film must be. `film`: exactly these clips, in this order. `most` and `least`: seconds. `clean`: the camera is never on the
 * ground. `whole`: nothing else is cut off. `title`: it has one.
 */
export interface VideoGoal {
  film?: string[];
  has?: string[];
  without?: string[];
  first?: string;
  last?: string;
  most?: number;
  least?: number;
  clean?: boolean;
  whole?: boolean;
  title?: boolean | string;
  sound?: string;
  played?: boolean;
  key?: string;
}

export function videoIs(w: VideoWork, g: VideoGoal, spec: VideoProps): boolean {
  const ids = w.film.map((p) => p.clip);
  const long = lengthOf(spec, w);
  if (g.film && g.film.join() !== ids.join()) return false;
  if (g.has?.some((id) => !ids.includes(id)) || g.without?.some((id) => ids.includes(id))) return false;
  if ((g.first && ids[0] !== g.first) || (g.last && ids.at(-1) !== g.last)) return false;
  if (long > (g.most ?? Infinity) || long < (g.least ?? 0)) return false;
  if (g.clean && w.film.some((p) => secondsOf(spec, p).some((x) => x.oops))) return false;
  if (g.whole && w.film.some((p) => secondsOf(spec, p).filter((x) => !x.oops).length < clipOf(spec, p).secs - (clipOf(spec, p).oops?.secs ?? 0))) return false;
  if (g.title !== undefined && (typeof g.title === "string" ? w.title !== g.title : !!w.title !== g.title)) return false;
  if (g.sound && w.sound !== g.sound) return false;
  return g.played === undefined || !!w.played === g.played;
}

/** What is wrong with a film in a lesson. */
export function videoProblems(spec: VideoProps & { start: VideoWork; goals: VideoGoal[] }, answer: VideoWork): string[] {
  const out: string[] = [];
  const ids = spec.clips.map((c) => c.id);
  if (new Set(ids).size < ids.length) out.push("two clips have the same id");
  for (const c of spec.clips) if (c.oops && c.oops.secs >= c.secs) out.push(`there is nothing good in "${c.id}"`);
  const used = [...spec.start.film, ...answer.film];
  for (const id of [...used.map((p) => p.clip), ...spec.goals.flatMap((g) => [g.film ?? [], g.has ?? [], g.without ?? [], g.first ?? [], g.last ?? []].flat())]) if (!ids.includes(id)) out.push(`there is no clip "${id}"`);
  for (const w of [spec.start, answer]) {
    if (new Set(w.film.map((p) => p.clip)).size < w.film.length) out.push("a clip is in the film twice");
    if (w.title && !spec.titles?.includes(w.title)) out.push(`"${w.title}" isn't one of the titles`);
    if (w.sound && !spec.sounds?.some((x) => x.id === w.sound)) out.push(`there is no sound "${w.sound}"`);
  }
  for (const p of answer.film) {
    const first = spec.start.film.find((x) => x.clip === p.clip);
    if (first && cutOf(p).some((n, k) => n < cutOf(first)[k])) out.push(`what is cut off "${p.clip}" can't be put back`);
  }
  return out;
}

const ID = s.text();
const IDS = s.opt(s.arr(ID, 1, 7));
const flag = s.opt(s.bool());
const ICON = s.str(ICON_NAMES);
export const VIDEO_WORK = s.obj({ film: s.arr(s.obj({ clip: ID, cut: s.opt(s.arr(s.int(0, 8), 2, 2)) }), 0, 7), title: s.opt(s.text()), sound: s.opt(ID), played: flag });
export const VIDEO_GOAL = s.obj({ film: IDS, has: IDS, without: IDS, first: s.opt(ID), last: s.opt(ID), most: s.opt(s.int(1, 60)), least: s.opt(s.int(1, 60)), clean: flag, whole: flag, title: s.opt(s.union(s.bool(), s.text())), sound: s.opt(ID), played: flag, key: s.opt(s.text()) });
export const VIDEO_PROPS = {
  clips: s.arr(s.obj({ id: ID, name: s.text(), icon: ICON, place: s.str(PLACES), shot: s.str(SHOTS), secs: s.int(1, 9), hear: s.opt(s.text()), oops: s.opt(s.obj({ at: s.str(["start", "end"]), secs: s.int(1, 8) })) }), 1, 7),
  board: s.opt(s.arr(s.text(), 1, 5)),
  titles: s.opt(s.arr(s.text(), 1, 4)),
  sounds: s.opt(s.arr(s.obj({ id: ID, text: s.text(), icon: ICON, says: s.opt(s.text()) }), 1, 3)),
};
