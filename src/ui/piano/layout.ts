// Where everything goes on the stave. Sizes are in SVG units: one stave space is 10.
import { MIDDLE_C, stepOf } from "../../core/piano/notes";
import type { Bar, Mark, Note, Score } from "../../core/piano/score";

export const SPACE = 10;
export const TREBLE_TOP = 28;
const TREBLE_BOTTOM = TREBLE_TOP + 4 * SPACE; // the E line
/** Lines and spaces from middle C: up to the bottom line of the treble stave (E), and down to the top line of the bass stave (A). */
const TO_LINES = 2;

/** Words go between the staves, so songs with words need more room there. */
export const bassTop = (words: boolean) => TREBLE_BOTTOM + (words ? 58 : 42);
export const heightOf = (words: boolean) => bassTop(words) + 4 * SPACE + 26;

export function noteY({ midi, hand }: Note, words: boolean) {
  const up = ((stepOf(midi) - stepOf(MIDDLE_C)) * SPACE) / 2;
  const reach = (TO_LINES * SPACE) / 2;
  return hand === "right" ? TREBLE_BOTTOM + reach - up : bassTop(words) - reach - up;
}

const CLEF_WIDTH = 38;
const TIME_WIDTH = 22;
const BAR_PADDING = 20;

/** Longer notes get more room, but not twice as much for twice the length. */
const room = (beats: number) => 0.45 + 0.55 * beats ** 0.75;
/** Room for a note or rest. A long word under a short note needs more. */
const roomFor = (m: Mark) => (m.kind === "rest" ? room(m.rest.beats) : Math.max(room(m.note.beats), m.note.word ? 0.7 + 0.1 * m.note.word.length : 0));
const roomIn = (bar: Bar) => bar.marks.reduce((sum, m) => sum + roomFor(m), 0);

export interface Placed {
  mark: Mark;
  x: number;
}

export interface LaidLine {
  marks: Placed[];
  /** The bar lines, the last one at the end of the line. */
  bars: number[];
  timeX?: number;
}

/** The tune cut into lines of `perLine` full bars. A short first bar goes in front of the first line. */
export function linesOf(score: Score, perLine: number): Bar[][] {
  const extra = score.pickup ? 1 : 0;
  const lines: Bar[][] = [];
  for (let i = 0; i < score.bars.length; ) {
    const n = perLine + (i === 0 ? extra : 0);
    lines.push(score.bars.slice(i, i + n));
    i += n;
  }
  return lines;
}

/** Spread one line's bars over `width`. */
export function layLine(bars: Bar[], width: number, showTime: boolean): LaidLine {
  const from = CLEF_WIDTH + (showTime ? TIME_WIDTH : 0);
  const unit = (width - from - 2 - bars.length * BAR_PADDING) / bars.reduce((sum, b) => sum + roomIn(b), 0);
  const marks: Placed[] = [];
  const ends: number[] = [];
  let x = from;
  for (const bar of bars) {
    x += BAR_PADDING;
    for (const mark of bar.marks) {
      marks.push({ mark, x });
      x += unit * roomFor(mark);
    }
    ends.push(x);
  }
  return { marks, bars: ends, timeX: showTime ? CLEF_WIDTH : undefined };
}

/** Pairs of quavers in the same beat and hand, joined with a beam. Any other quaver gets a tail. */
export function beamed(bar: Bar): [Note, Note][] {
  const pairs: [Note, Note][] = [];
  const { marks } = bar;
  for (let i = 0; i + 1 < marks.length; i++) {
    const [a, b] = [marks[i], marks[i + 1]];
    if (a.kind !== "note" || b.kind !== "note" || a.note.beats !== 0.5 || b.note.beats !== 0.5) continue;
    if (a.note.hand === b.note.hand && Number.isInteger(a.note.start)) pairs.push([a.note, b.note]);
  }
  return pairs;
}
