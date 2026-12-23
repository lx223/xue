// The first page a new family sees: the child chooses what Pip is, then hands over to a grown-up for the set-up form.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import type { Look } from "../core/pip/decorations";
import type { PipView } from "../pip3d/stage";
import { Buddy } from "./Buddy";
import { BodyButtons, ColourButtons, Spinner } from "./dress/parts";
import { PasteCard } from "./install/Install";
import { setLook, useLook, useStage } from "./pip-look";
import { Bubble, useSpoken } from "./SpeechBubble";

const HELLO = "Hello! I'm Pip, and we're going to learn together. What shall I look like?";

export function Welcome({ onDone }: { onDone: () => void }) {
  const stage = useStage();
  const look = useLook();
  const pip = useRef<PipView | null>(null);
  const [said, setSaid] = useState(""); // browsers stay silent until the first tap, so HELLO is only shown
  const { talking, say } = useSpoken(said);
  const pick = (next: Look, line: string) => {
    setLook(next);
    setSaid(line);
  };

  return (
    <div className="dr-page wl-page">
      <PasteCard small />
      <h1>Choose your Pip</h1>
      <div className="dr-columns">
        <div className="dr-pip">
          <Spinner pip={pip} colour={look.colour}>
            <Buddy mood={said ? "happy" : "wave"} talking={talking} size={260} viewRef={pip} />
          </Spinner>
          <div className="dr-says">
            <Bubble line={said || HELLO} onSay={said ? say : () => setSaid(HELLO)} />
          </div>
        </div>
        {/* Nothing to tap until it is known what fits here, or a button could move away from the finger. */}
        <div className="wl-choices" style={stage === undefined ? { visibility: "hidden" } : undefined}>
          {stage && (
            <div className="dr-grid" role="group" aria-label="What Pip is">
              <BodyButtons stage={stage} look={look} pip={pip} onPick={pick} />
            </div>
          )}
          <div className="wl-colours" role="group" aria-label="Colour">
            <ColourButtons look={look} pip={pip} onPick={pick} />
          </div>
          <Button className="btn btn-go" onClick={onDone}>
            That's my Pip! ▶
          </Button>
        </div>
      </div>
    </div>
  );
}
