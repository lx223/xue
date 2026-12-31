// What Pip hears from the child's own piano, as it happens: how loud it is, which key it was, and whether that was right.
import { useEffect, useRef, useState } from "react";
import { isWhite, keyName, type Midi } from "../../core/piano/notes";
import type { Instrument } from "./instrument";
import { Keyboard, type Letters, type Mark } from "./Keyboard";

/** "unclear": there is sound, but no note in it. "nothing": it has been quiet for a long time. */
type Sense = "listening" | "talking" | "unclear" | "nothing";

const LOOK_MS = 60;
/** This much sound, for this long, ought to have been a note. */
const LOUD = 0.25;
const UNCLEAR_MS = 1500;
const NOTHING_MS = 9000;
/** How long the screen says which note it was. */
const REMEMBER_MS = 2500;

const TEXT: Record<Sense, string> = {
  listening: "I'm listening. Play your piano!",
  talking: "I'll listen when I've finished talking.",
  unclear: "I hear something, but not a clear note. Play one key at a time.",
  nothing: "I can't hear your piano yet. Play louder, or move me closer to it.",
};

interface HearingProps {
  instrument: Instrument;
  /** The key to play next, if the child may see it. */
  glow?: Midi[];
  /** The key that Pip heard last, and what it thought of it. */
  mark?: Mark;
  letters?: Letters;
}

export function Hearing({ instrument, glow, mark, letters = "letters" }: HearingProps) {
  const { heard, last, hearing } = instrument;
  const meter = useRef<HTMLSpanElement>(null);
  const [sense, setSense] = useState<Sense>("listening");
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    if (!last) return;
    setFresh(true);
    const timer = setTimeout(() => setFresh(false), REMEMBER_MS);
    return () => clearTimeout(timer);
  }, [last]);

  useEffect(() => {
    if (heard !== "mic") return;
    let [loudFor, quietFor] = [0, 0];
    const timer = setInterval(() => {
      const { level, talking, noteAt } = hearing.current;
      meter.current?.style.setProperty("--level", level.toFixed(2));
      const sinceNote = performance.now() - noteAt;
      loudFor = level > LOUD && !talking && sinceNote > UNCLEAR_MS ? loudFor + LOOK_MS : 0;
      quietFor = level > LOUD || talking || sinceNote < NOTHING_MS ? 0 : quietFor + LOOK_MS;
      setSense(talking ? "talking" : loudFor > UNCLEAR_MS ? "unclear" : quietFor > NOTHING_MS ? "nothing" : "listening");
    }, LOOK_MS);
    return () => clearInterval(timer);
  }, [heard, hearing]);

  const name = (m: Midi) => (letters === "fingers" && !isWhite(m) ? "a black key" : keyName(m)); // sharps come later
  const said = fresh && last ? `I heard ${name(last.midi)}${mark?.kind === "right" ? " ✓" : ""}` : heard === "mic" ? TEXT[sense] : "Play your keyboard!";
  return (
    <div className="pn-hearing" data-mark={(fresh && mark?.kind) || undefined}>
      <p className="pn-heard">
        {heard === "mic" ? (
          <span className="pn-meter" ref={meter} aria-hidden="true">
            🎤
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : (
          <span aria-hidden="true">🔌</span>
        )}
        <span className="pn-said">
          <span role="status">{said}</span>
          {heard === "mic" && sense === "nothing" && !fresh && hearing.current.microphone && <small>Microphone: {hearing.current.microphone}</small>}
        </span>
      </p>
      <Keyboard letters={letters} glow={glow} mark={fresh ? mark : undefined} />
    </div>
  );
}
