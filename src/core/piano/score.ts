// Reads a tune written as text. Bars are split by "|". Each note is a letter and a length:
//   C D E F G A   right hand, middle C upwards (top stave)
//   c b a g f     left hand, middle C downwards (bottom stave)
//   C# or C' c,   the black key above, or the key an octave higher or lower. These are only heard and copied, never written on a stave
//   z             a rest
//   (nothing) 1 beat    2, 3, 4 that many beats    .  one and a half beats    /  half a beat
// "E. D/ D2 | g C" is a dotted crotchet, a quaver and a minim, then two crotchets.
import type { Hand, Midi } from "./notes";

const PITCHES: Record<string, Midi> = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71, c: 60, b: 59, a: 57, g: 55, f: 53 };
const OCTAVES: Record<string, number> = { "": 0, "'": 12, ",": -12 };
const LENGTHS: Record<string, number> = { "": 1, "2": 2, "3": 3, "4": 4, ".": 1.5, "/": 0.5 };

export interface Note {
  /** Position among the tune's notes, rests not counted. */
  index: number;
  midi: Midi;
  hand: Hand;
  /** In beats from the start of the tune. */
  start: number;
  beats: number;
  word?: string;
}

export interface Rest {
  start: number;
  beats: number;
}

export type Mark = { kind: "note"; note: Note } | { kind: "rest"; rest: Rest };

export interface Bar {
  start: number;
  beats: number;
  marks: Mark[];
}

export interface Score {
  /** Beats in a full bar. */
  time: number;
  bars: Bar[];
  notes: Note[];
  beats: number;
  /** Beats in the short bar some tunes begin with, or 0. */
  pickup: number;
}

/** `words` has one syllable for each note, split by spaces. "_" stands for a space inside a syllable's label. */
export function parseScore(text: string, time = 4, words?: string): Score {
  const syllables = words?.split(/\s+/).map((w) => w.replaceAll("_", " "));
  const notes: Note[] = [];
  let at = 0;
  const bars = text.split("|").map((bar): Bar => {
    const start = at;
    const marks = bar.trim().split(/\s+/).map((token): Mark => {
      const m = /^([A-Ga-gz])(#?)([',]?)([234./]?)$/.exec(token);
      if (!m || (m[1] !== "z" && PITCHES[m[1]] === undefined)) throw new Error(`can't read "${token}" in the tune "${text}"`);
      const [beats, begins] = [LENGTHS[m[4]], at];
      at += beats;
      if (m[1] === "z") return { kind: "rest", rest: { start: begins, beats } };
      const note: Note = { index: notes.length, midi: PITCHES[m[1]] + (m[2] ? 1 : 0) + OCTAVES[m[3]], hand: m[1] < "a" ? "right" : "left", start: begins, beats, word: syllables?.[notes.length] };
      notes.push(note);
      return { kind: "note", note };
    });
    return { start, beats: at - start, marks };
  });
  return { time, bars, notes, beats: at, pickup: bars[0].beats < time ? bars[0].beats : 0 };
}

/** A pause in a made-up tune is cut to this, in beats, and so is a note. */
const LONGEST = 1.5;

/** What the child made up, one beat a second, to play back to them. It has no bars. */
export function madeUp(played: { midi: Midi; seconds: number }[]): Score {
  let at = 0;
  const notes = played.map(({ midi, seconds }, index): Note => {
    const start = at;
    const next = played[index + 1];
    at += next ? Math.min(LONGEST, Math.max(0.05, next.seconds - seconds)) : LONGEST;
    return { index, midi, hand: midi < 60 ? "left" : "right", start, beats: at - start };
  });
  return { time: 4, bars: [], notes, beats: at, pickup: 0 };
}
