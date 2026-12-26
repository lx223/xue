// The well done after a right answer: loud, then gone. It moves on by itself, or as soon as the child taps Next.
import { Button } from "@ui-sdk/react/button";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import type { PipView } from "../../pip3d/stage";
import { useKeys } from "../../widgets/keys";
import { Buddy } from "../Buddy";
import { useSpoken } from "../SpeechBubble";
import { Confetti } from "./Confetti";
import { CONFETTI_MS } from "./confetti-pieces";
import { playFanfare } from "./fanfare";

/** How long to wait for a slow voice to finish the line. */
const LONGEST_MS = 4000;

interface CheerProps {
  /** A few words at most: they fill the screen. */
  line: string;
  /** Stay for now, because something is open on top. */
  hold?: boolean;
  onDone: () => void;
}

export function Cheer({ line, hold = false, onDone }: CheerProps) {
  const [said, setSaid] = useState(false);
  const [seen, setSeen] = useState(false);
  const { talking } = useSpoken(line, () => setSaid(true));
  const pip = useRef<PipView | null>(null);
  const finished = useRef(false);
  const finish = () => {
    if (finished.current) return; // a tap just as it moves on by itself
    finished.current = true;
    onDone();
  };
  const latestFinish = useRef(finish);
  latestFinish.current = finish;

  useEffect(() => {
    playFanfare();
    pip.current?.spin(2 * Math.PI);
    const timers = [setTimeout(() => setSeen(true), CONFETTI_MS), setTimeout(() => setSaid(true), LONGEST_MS)];
    return () => timers.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (said && seen && !hold) latestFinish.current();
  }, [said, seen, hold]);
  useKeys((e) => {
    if (e.key === "Enter" && !e.repeat) finish();
  }, !hold);

  return (
    <div className="screen-center cheer">
      <div className="cheer-sky" aria-hidden />
      <div className="cheer-pip">
        <Buddy mood="wow" talking={talking} size={260} viewRef={pip} />
      </div>
      <p className="cheer-line" role="status" aria-label={line}>
        <Letters line={line} />
      </p>
      <Button className="btn btn-go btn-big" onClick={finish}>
        Next ▶
      </Button>
      <Confetti />
    </div>
  );
}

/** Each letter lands a moment after the one before. Words stay whole when the line wraps. */
function Letters({ line }: { line: string }) {
  let n = 0;
  return line.split(" ").map((word, w) => (
    <span key={w} className="cheer-word" aria-hidden>
      {[...word].map((letter, i) => (
        <span key={i} style={{ "--n": n++ } as CSSProperties}>
          {letter}
        </span>
      ))}
    </span>
  ));
}
