// A line of music before the child can read notes: a bubble for each one. Longer bubbles last longer, and higher ones sound higher.
// White keys have their letter in them, and black keys the number of the finger that plays them.
import { fingerNumber, isWhite, letterOf } from "../../core/piano/notes";
import type { Bar, Note } from "../../core/piano/score";
import type { NoteState } from "./Stave";

const EDGE = 8;
const TALL = 30;
const GAP = 4;
/** The highest and lowest bubbles are at most this far apart. */
const CLIMB = 64;
const STEP = 9;
const WORDS = 22;

interface TrailProps {
  bars: Bar[];
  /** Every note of the tune, so that a note is at the same height on each line. */
  tune: Note[];
  /** Beats there is room for, so that a beat is as wide on each line. */
  room: number;
  width: number;
  words?: boolean;
  /** For finding a note by ear: don't say which it is, or show how high. */
  secret?: boolean;
  stateOf?: (index: number) => NoteState | undefined;
  label: string;
}

export function Trail({ bars, tune, room, width, words = false, secret = false, stateOf, label }: TrailProps) {
  const pitches = tune.map((n) => n.midi);
  const [low, high] = [Math.min(...pitches), Math.max(...pitches)];
  const step = Math.min(STEP, CLIMB / Math.max(1, high - low));
  const height = 2 * EDGE + TALL + (high - low) * step + (words ? WORDS : 0);
  const beat = (width - 2 * EDGE) / room;
  const xOf = (at: number) => EDGE + (at - bars[0].start) * beat;
  return (
    <svg className="pn-stave pn-trail" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      {bars
        .flatMap((b) => b.marks)
        .map((mark) => {
          if (mark.kind === "rest") return null;
          const { note } = mark;
          const [x, wide] = [xOf(note.start), note.beats * beat - GAP];
          const y = EDGE + (secret ? 0 : (high - note.midi) * step);
          return (
            <g key={note.index} className="pn-note pn-bubble" data-state={stateOf?.(note.index)} data-hand={note.hand}>
              <rect x={x} y={y} width={wide} height={TALL} rx={Math.min(wide, TALL) / 2} />
              <text className="pn-in-bubble" x={x + Math.min(wide, TALL + 8) / 2} y={y + TALL / 2 + 6}>
                {secret ? "?" : isWhite(note.midi) ? letterOf(note.midi) : fingerNumber(note.midi)}
              </text>
              {words && note.word && (
                <text className="pn-word" x={x + Math.min(wide, TALL + 8) / 2} y={height - 9}>
                  {note.word}
                </text>
              )}
            </g>
          );
        })}
    </svg>
  );
}
