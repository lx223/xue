import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { Mood } from "../core/stages/types";
import { Buddy } from "./Buddy";
import { speak } from "./speech";

/** Buddy + bubble. Speaks the line when it changes; tap 🔊 to hear it again. Calls onSpoken when done. */
export function BuddySays({
  line,
  mood = "happy",
  onSpoken,
  size = 120,
}: {
  line: string;
  mood?: Mood;
  onSpoken?: () => void;
  size?: number;
}) {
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
    if (line) say();
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- a counter, not a DOM node: the latest value is the one to bump
      token.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line]);

  return (
    <div className="buddy-says">
      <Buddy mood={mood} talking={talking} size={size} />
      {line && (
        <div className="bubble">
          <p>{line}</p>
          <Button className="btn-icon" onClick={say} aria-label="say it again">
            🔊
          </Button>
        </div>
      )}
    </div>
  );
}
