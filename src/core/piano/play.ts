// Marks a child's playing. Two ways: waiting for each note (no clock), or in time with Pip.
import type { Midi } from "./notes";
import type { Score } from "./score";

/** Wait for each note in turn. */
export interface Turn {
  /** The note to play next. Equal to the number of notes once the tune is finished. */
  at: number;
  /** Notes played right at the first try. */
  right: number;
  /** The wrong key pressed last, while still on the same note. */
  slip?: Midi;
}

export const START: Turn = { at: 0, right: 0 };

export function playNote({ notes }: Score, turn: Turn, midi: Midi): Turn {
  if (turn.at >= notes.length) return turn;
  if (midi !== notes[turn.at].midi) return { ...turn, slip: midi };
  return { at: turn.at + 1, right: turn.right + (turn.slip === undefined ? 1 : 0) };
}

/** How far from the beat a note still counts, in beats and at most in seconds. Generous: these are first tunes, played with one finger at a time. */
const NEAR_BEATS = 0.45;
const NEAR_SECONDS = 0.35;

/** Play in time. Times are in seconds from the first note of the tune. */
export class InTime {
  /** Which notes were played in time. */
  readonly hit: Set<number> = new Set();
  private readonly beat: number;

  constructor(
    private readonly score: Score,
    bpm: number,
  ) {
    this.beat = 60 / bpm;
  }

  /** The note this key press was for, or undefined if it wasn't in time for any. */
  press(midi: Midi, seconds: number): number | undefined {
    const near = Math.min(NEAR_BEATS * this.beat, NEAR_SECONDS);
    const away = (start: number) => Math.abs(start * this.beat - seconds);
    const note = this.score.notes
      .filter((n) => n.midi === midi && !this.hit.has(n.index) && away(n.start) <= near)
      .sort((x, y) => away(x.start) - away(y.start))[0];
    if (note) this.hit.add(note.index);
    return note?.index;
  }
}

/** The note sounding at this beat: the last one that has started. */
export const noteAt = ({ notes }: Score, beat: number) => notes.filter((n) => n.start <= beat + 0.001).length - 1;

/** Beats Pip counts before the first note: a full bar, and the rest of the short bar if the tune starts with one. */
export const countIn = ({ time, pickup }: Score) => time + (pickup ? time - pickup : 0);
