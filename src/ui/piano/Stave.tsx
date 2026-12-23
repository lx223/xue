// One line of piano music: both staves, with the notes, their letters and the words of the song.
import { letterOf, MIDDLE_C } from "../../core/piano/notes";
import type { Bar, Note } from "../../core/piano/score";
import { GLYPHS } from "./glyphs";
import { bassTop, beamed, heightOf, layLine, noteY, SPACE, TREBLE_TOP } from "./layout";

const HEAD = 1.18 * SPACE; // width of a note head
const STEM = 3.4 * SPACE;
const BEAM = 5;

export type NoteState = "now" | "good" | "missed";

interface StaveProps {
  bars: Bar[];
  time: number;
  width: number;
  /** Show the number of beats in a bar: on the first line only. */
  showTime?: boolean;
  letters?: boolean;
  words?: boolean;
  stateOf?: (index: number) => NoteState | undefined;
  label: string;
}

const Glyph = ({ name, x, y }: { name: keyof typeof GLYPHS; x: number; y: number }) => <path d={GLYPHS[name]} transform={`translate(${x} ${y}) scale(${SPACE})`} />;

export function Stave({ bars, time, width, showTime = false, letters = false, words = false, stateOf, label }: StaveProps) {
  const { marks, bars: ends, timeX } = layLine(bars, width, showTime);
  const bass = bassTop(words);
  const height = heightOf(words);
  const xOf = new Map(marks.flatMap(({ mark, x }) => (mark.kind === "note" ? [[mark.note.index, x] as const] : [])));
  const beams = bars.flatMap(beamed);
  const inBeam = new Set(beams.flat().map((n) => n.index));
  const stem = (n: Note) => {
    const [x, y, up] = [xOf.get(n.index)!, noteY(n, words), n.hand === "right"];
    return { x: up ? x + HEAD - 0.7 : x + 0.7, from: y + (up ? -1.6 : 1.6), to: y + (up ? -STEM : STEM) };
  };
  /** Stems joined by a beam all reach as far as the longest. */
  const beamY = ([a, b]: [Note, Note]) => (a.hand === "right" ? Math.min(stem(a).to, stem(b).to) : Math.max(stem(a).to, stem(b).to));
  const reach = new Map(beams.flatMap((pair) => pair.map((n) => [n.index, beamY(pair)] as const)));

  return (
    <svg className="pn-stave" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <g className="pn-lines">
        {[TREBLE_TOP, bass].flatMap((top) => [0, 1, 2, 3, 4].map((i) => <line key={`${top}-${i}`} x1={1} x2={width - 1} y1={top + i * SPACE} y2={top + i * SPACE} />))}
        {[1, ...ends].map((x, i) => (
          <line key={i} className="pn-barline" x1={Math.min(x, width - 1)} x2={Math.min(x, width - 1)} y1={TREBLE_TOP} y2={bass + 4 * SPACE} />
        ))}
      </g>
      <Glyph name="trebleClef" x={6} y={TREBLE_TOP + 3 * SPACE} />
      <Glyph name="bassClef" x={6} y={bass + SPACE} />
      {timeX !== undefined &&
        [TREBLE_TOP, bass].map((top) => (
          <g key={top}>
            <Glyph name={time === 3 ? "three" : "four"} x={timeX} y={top + SPACE} />
            <Glyph name="four" x={timeX} y={top + 3 * SPACE} />
          </g>
        ))}
      {marks.map(({ mark, x }) => {
        if (mark.kind === "rest") return <Glyph key={`rest-${mark.rest.start}`} name="crotchetRest" x={x} y={TREBLE_TOP + 2 * SPACE} />;
        const { note } = mark;
        const y = noteY(note, words);
        const { x: stemX, from, to } = stem(note);
        const right = note.hand === "right";
        return (
          <g key={note.index} className="pn-note" data-state={stateOf?.(note.index)}>
            <ellipse className="pn-halo" cx={x + HEAD / 2} cy={y} rx={13} ry={12} />
            {note.midi === MIDDLE_C && <line className="pn-ledger" x1={x - 5} x2={x + HEAD + 5} y1={y} y2={y} />}
            <Glyph name={note.beats >= 4 ? "wholeHead" : note.beats >= 2 ? "openHead" : "solidHead"} x={note.beats >= 4 ? x - 2.5 : x} y={y} />
            {note.beats < 4 && <line className="pn-stem" x1={stemX} x2={stemX} y1={from} y2={reach.get(note.index) ?? to} />}
            {note.beats === 0.5 && !inBeam.has(note.index) && <Glyph name={right ? "quaverTailUp" : "quaverTailDown"} x={stemX - 0.7} y={to} />}
            {(note.beats === 1.5 || note.beats === 3) && <circle cx={x + HEAD + 6} cy={(y - TREBLE_TOP) % SPACE === 0 || !right ? y - 4 : y} r={2.2} />}
            {letters && (
              <text className="pn-letter" x={x + HEAD / 2} y={right ? 14 : height - 6}>
                {letterOf(note.midi)}
              </text>
            )}
            {words && note.word && (
              <text className="pn-word" x={x + HEAD / 2} y={(TREBLE_TOP + 4 * SPACE + bass) / 2 + 9}>
                {note.word}
              </text>
            )}
          </g>
        );
      })}
      {beams.map((pair) => {
        const [a, b] = pair.map(stem);
        const y = beamY(pair);
        return <rect key={pair[0].index} className="pn-beam" x={a.x - 0.7} width={b.x - a.x + 1.4} y={pair[0].hand === "right" ? y : y - BEAM} height={BEAM} />;
      })}
    </svg>
  );
}
