// Stop-motion: move a toy, take a photo, move it again. The photos, one after another, are the film.
import { s } from "../schema";

export interface Frame {
  /** Where the toy was, from 0 to 100. */
  at: number;
  /** Somebody's hand is in the photo. */
  hand?: boolean;
}
export interface FilmWork {
  frames: Frame[];
  /** Where the toy is now. */
  at: number;
  /** The film was played, as it is now. */
  played?: boolean;
}

export const TINY = 5;
export const BIG = 30;
export const MOST_FRAMES = 16;

export const moveToy = (w: FilmWork, by: number): FilmWork => ({ ...w, at: Math.max(0, Math.min(100, w.at + by)) });
export const shoot = ({ frames, at }: FilmWork): FilmWork => (frames.length < MOST_FRAMES ? { frames: [...frames, { at }], at } : { frames, at });
/** Take a photo out of the film. After the last one, the toy goes back to where it was in the photo before. */
export const takeOut = ({ frames, at }: FilmWork, i: number): FilmWork => ({ frames: frames.filter((_, j) => j !== i), at: i === frames.length - 1 ? (frames.at(-2)?.at ?? 0) : at });

/** How far the toy goes from each photo to the next. */
export const jumps = ({ frames }: FilmWork): number[] => frames.slice(1).map((f, i) => Math.abs(f.at - frames[i].at));

/**
 * One thing the film must be. `frames`: at least this many photos. `reach`: the toy ends this far along, or further.
 * `smooth`: it never moves more than this far between photos. `jumpy`: it once moves this far or more.
 * `moving`: it moves between every two photos. `hands: false`: no hand is in any photo. `played`: the child has watched it.
 */
export interface FilmGoal {
  frames?: number;
  reach?: number;
  smooth?: number;
  jumpy?: number;
  moving?: boolean;
  hands?: boolean;
  played?: boolean;
  key?: string;
}

const flag = s.opt(s.bool());
const place = s.num({ min: 0, max: 100 });
export const FILM_WORK = s.obj({ frames: s.arr(s.obj({ at: place, hand: flag }), 0, MOST_FRAMES), at: place, played: flag });
export const FILM_GOAL = s.obj({ frames: s.opt(s.int(2, MOST_FRAMES)), reach: s.opt(place), smooth: s.opt(place), jumpy: s.opt(place), moving: flag, hands: flag, played: flag, key: s.opt(s.text()) });

export function filmIs(w: FilmWork, g: FilmGoal): boolean {
  const by = jumps(w);
  if (g.frames !== undefined && w.frames.length < g.frames) return false;
  if (g.reach !== undefined && (w.frames.at(-1)?.at ?? 0) < g.reach) return false;
  if (g.smooth !== undefined && by.some((x) => x > g.smooth!)) return false;
  if (g.jumpy !== undefined && !by.some((x) => x >= g.jumpy!)) return false;
  if (g.moving !== undefined && by.every((x) => x > 0) !== g.moving) return false;
  if (g.hands !== undefined && w.frames.some((f) => f.hand) !== g.hands) return false;
  return g.played === undefined || !!w.played === g.played;
}
