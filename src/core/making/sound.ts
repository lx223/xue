// Editing a recording: split it, take pieces out, trim the ends, and turn the music under it up or down. A recording is a
// row of short sounds, each about a second long: words, a noise, or a second of nothing.
import { s } from "../schema";

export const HUSH = "…";
export const NOISES = ["cough", "bang"] as const;
export const isNoise = (x: string): boolean => (NOISES as readonly string[]).includes(x);

export interface SoundWork {
  /** The recording, in the pieces it has been split into. */
  pieces: string[][];
  /** How loud the music track is, from 0 (off) to 3 (louder than the voice). Absent: there is no music track. */
  music?: number;
  /** The child has listened to it, as it is now. */
  played?: boolean;
}
export const LOUDEST = 3;

const changed = ({ pieces, music }: SoundWork, next: Partial<SoundWork>): SoundWork => ({ pieces, ...(music === undefined ? {} : { music }), ...next });
/** Split a piece in two, before its sound number `at`. */
export const split = (w: SoundWork, piece: number, at: number): SoundWork =>
  changed(w, { pieces: w.pieces.flatMap((p, i) => (i === piece && at > 0 && at < p.length ? [p.slice(0, at), p.slice(at)] : [p])) });
export const cutOut = (w: SoundWork, piece: number): SoundWork => changed(w, { pieces: w.pieces.filter((_, i) => i !== piece) });
/** Cut one sound off an end of a piece. */
export const trim = (w: SoundWork, piece: number, end: "start" | "end"): SoundWork =>
  changed(w, { pieces: w.pieces.map((p, i) => (i !== piece ? p : end === "start" ? p.slice(1) : p.slice(0, -1))).filter((p) => p.length) });
export const setMusic = (w: SoundWork, music: number): SoundWork => changed(w, { music: Math.max(0, Math.min(LOUDEST, music)) });
export const allOf = (w: SoundWork): string[] => w.pieces.flat();

/**
 * One thing the recording must be. `starts`, `ends`: with this sound. `without`: none of these is in it.
 * `keeps`: these are all still in it, in this order. `music`: the music is this loud, from and to.
 */
export interface SoundGoal {
  starts?: string;
  ends?: string;
  without?: string[];
  keeps?: string[];
  music?: number[];
  played?: boolean;
  key?: string;
}

const flag = s.opt(s.bool());
const level = s.int(0, LOUDEST);
export const SOUND_WORK = s.obj({ pieces: s.arr(s.arr(s.text(), 1), 1, 8), music: s.opt(level), played: flag });
export const SOUND_GOAL = s.obj({ starts: s.opt(s.text()), ends: s.opt(s.text()), without: s.opt(s.arr(s.text(), 1)), keeps: s.opt(s.arr(s.text(), 1)), music: s.opt(s.arr(level, 2, 2)), played: flag, key: s.opt(s.text()) });

export function soundIs(w: SoundWork, g: SoundGoal): boolean {
  const all = allOf(w);
  if (g.starts && all[0] !== g.starts) return false;
  if (g.ends && all.at(-1) !== g.ends) return false;
  if (g.without?.some((x) => all.includes(x))) return false;
  if (g.keeps) {
    let from = 0;
    for (const x of g.keeps) {
      const i = all.indexOf(x, from);
      if (i < 0) return false;
      from = i + 1;
    }
  }
  if (g.music && ((w.music ?? 0) < g.music[0] || (w.music ?? 0) > g.music[1])) return false;
  return g.played === undefined || !!w.played === g.played;
}
