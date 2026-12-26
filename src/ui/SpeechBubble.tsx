import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { Mood } from "../core/stages/types";
import { Buddy } from "./Buddy";
import { speak } from "./speech";

/** Speaks the line when it changes, unless `quietly`. `talking` while it is being said; `say` says it again. */
export function useSpoken(line: string, onSpoken?: () => void, quietly = false) {
  const [talking, setTalking] = useState(false);
  const cb = useRef(onSpoken);
  cb.current = onSpoken;
  const token = useRef(0); // only the latest utterance of a mounted bubble may report "spoken"

  const say = () => {
    const mine = ++token.current;
    setTalking(true);
    void speak(line).then(() => {
      if (mine !== token.current) return;
      setTalking(false);
      cb.current?.();
    });
  };

  useEffect(() => {
    if (line && !quietly) say();
    else setTalking(false);
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- a counter, not a DOM node: the latest value is the one to bump
      token.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line]);

  return { talking, say };
}

interface BuddySaysProps {
  line: string;
  mood?: Mood;
  onSpoken?: () => void;
  size?: number;
  /** Only show the line. For when Pip is listening through the microphone, which it can't do while it talks. */
  quietly?: boolean;
}

/** Buddy + bubble. Speaks the line when it changes; tap 🔊 to hear it again. Calls onSpoken when done. */
export function BuddySays({ line, mood = "happy", onSpoken, size = 120, quietly }: BuddySaysProps) {
  const { talking, say } = useSpoken(line, onSpoken, quietly);
  return (
    <div className="buddy-says">
      <Buddy mood={mood} talking={talking} size={size} />
      {line && <Bubble line={line} onSay={say} />}
    </div>
  );
}

export function Bubble({ line, onSay }: { line: string; onSay: () => void }) {
  return (
    <div className="bubble">
      <p>{line}</p>
      <Button className="btn-icon" onClick={onSay} aria-label="say it again">
        🔊
      </Button>
    </div>
  );
}
