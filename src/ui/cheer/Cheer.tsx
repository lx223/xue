// The well done after a right answer: loud, then gone. It moves on by itself, or as soon as the child taps Next.
// Every third one is a greeting, such as a high five: it waits a little longer, so the child can tap Pip to join in.
import { Button } from "@ui-sdk/react/button";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { moveFor } from "../../core/pip/moves";
import { movesOwned } from "../../core/pip/wardrobe";
import type { PipView } from "../../pip3d/stage";
import { useKeys } from "../../widgets/keys";
import { Buddy } from "../Buddy";
import { useLook, useStage } from "../pip-look";
import { services } from "../services";
import { useSpoken } from "../SpeechBubble";
import { Confetti } from "./Confetti";
import { CONFETTI_MS } from "./confetti-pieces";
import { playClap, playFanfare } from "./fanfare";
import { readTurn, saveTurn } from "./turn";

/** How long to wait for a slow voice to finish the line. */
const LONGEST_MS = 4000;
/** How long Pip holds out a hand, and how long joining in is enjoyed for. */
const OFFER_MS = 4000;
const JOINED_MS = 1100;

interface CheerProps {
  /** A few words at most: they fill the screen. */
  line: string;
  /** Stay for now, because something is open on top. */
  hold?: boolean;
  onDone: () => void;
}

export function Cheer({ line: praise, hold = false, onDone }: CheerProps) {
  const [said, setSaid] = useState(false);
  const [seen, setSeen] = useState(false);
  const [turn] = useState(readTurn);
  const look = useLook();
  const has3D = !!useStage();
  const [{ dance, greeting }] = useState(() => (has3D ? moveFor(turn, look, movesOwned(services.log.all())) : {})); // flat Pip can only jump for joy
  const [met, setMet] = useState(false);
  const line = greeting?.line ?? praise;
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
    if (!dance && !greeting) pip.current?.spin(2 * Math.PI); // the others need all of their time
    if (has3D) saveTurn(turn + 1);
    const timers = [setTimeout(() => setSeen(true), greeting ? OFFER_MS : CONFETTI_MS), setTimeout(() => setSaid(true), LONGEST_MS)];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when it appears
  }, []);
  useEffect(() => {
    if (!met || hold) return;
    const timer = setTimeout(() => latestFinish.current(), JOINED_MS);
    return () => clearTimeout(timer);
  }, [met, hold]);
  useEffect(() => {
    if (said && seen && !met && !hold) latestFinish.current();
  }, [said, seen, met, hold]);
  useKeys((e) => {
    if (e.key === "Enter" && !e.repeat) finish();
  }, !hold);

  const joinIn = () => {
    if (met) return;
    setMet(true);
    playClap();
  };
  const buddy = <Buddy mood="wow" talking={talking} size={260} move={dance ?? greeting?.id} met={met} viewRef={pip} />;

  return (
    <div className="screen-center cheer">
      <div className="cheer-sky" aria-hidden />
      <div className="cheer-pip">
        {greeting ? (
          <button type="button" className={`cheer-offer cheer-${greeting.id}`} data-met={met || undefined} aria-label={greeting.tap} onClick={joinIn}>
            {buddy}
            <span className="cheer-tap" aria-hidden>
              {!met ? "👆" : greeting.bump ? "💥" : "✨"}
            </span>
          </button>
        ) : (
          buddy
        )}
      </div>
      <p className="cheer-line" role="status" aria-label={line}>
        <Letters line={line} />
      </p>
      {greeting?.chinese && (
        <p className="cheer-chinese">
          <span lang="zh-Hans">{greeting.chinese.text}</span> {greeting.chinese.note}
        </p>
      )}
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
