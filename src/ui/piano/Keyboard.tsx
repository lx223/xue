// A picture of two octaves of a piano, with middle C in the middle: it shows which key to play, and which one Pip heard.
import { fingerNumber, isWhite, keyName, letterOf, type Midi, MIDDLE_C, whiteKeys } from "../../core/piano/notes";

/** A key that was just played. "heard": neither right nor wrong. `n` counts up, so the same key can light up twice in a row. */
export interface Mark {
  midi: Midi;
  kind: "right" | "wrong" | "heard";
  n: number;
}

/** What is written on the keys: letters on the white ones, or finger numbers on the black ones. */
export type Letters = "letters" | "fingers" | "none";

interface KeyboardProps {
  letters: Letters;
  glow?: Midi[];
  mark?: Mark;
}

const [LOW, HIGH] = [48, 72];
const WHITES = whiteKeys(LOW, HIGH);
const SHARE = 100 / WHITES.length;
const KEYS = [
  ...WHITES.map((midi, i) => ({ midi, left: i * SHARE, width: SHARE, className: "pn-white" })),
  ...WHITES.slice(0, -1).flatMap((m, i) => (isWhite(m + 1) ? [] : [{ midi: m + 1, left: (i + 0.7) * SHARE, width: 0.6 * SHARE, className: "pn-black" }])),
];

export function Keyboard({ letters, glow = [], mark }: KeyboardProps) {
  const face = (m: Midi) => (isWhite(m) ? letters === "letters" && letterOf(m) : letters === "fingers" && fingerNumber(m));
  return (
    <div className="pn-keys" role="img" aria-label={glow.length ? `piano keys, showing ${glow.map(keyName).join(", ")}` : "piano keys"}>
      {KEYS.map(({ midi, left, width, className }) => {
        const marked = mark?.midi === midi ? mark : undefined;
        return (
          <span
            key={marked ? `${midi}, ${marked.n}` : midi}
            className={className}
            style={{ left: `${left}%`, width: `${width}%` }}
            data-glow={glow.includes(midi) || undefined}
            data-mark={marked?.kind}
            data-c={midi === MIDDLE_C || undefined}
          >
            {face(midi)}
          </span>
        );
      })}
    </div>
  );
}
