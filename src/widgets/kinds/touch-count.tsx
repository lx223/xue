// Touch to count: tap each picture once. Each tap marks it with the next number and Pip says that number, so
// one-to-one counting is the action itself. When every picture is counted (or the child taps "Done"), they say
// how many: the last number counted. Answer: a number (or an option).
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { speak } from "../../ui/speech";
import { PicturesSVG } from "../../visuals/pictures";
import { VisualView } from "../../visuals/views";
import { RespondArea } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("touch-count", ({ spec, onAnswer }) => {
  const [marked, setMarked] = useState<Record<number, number>>({});
  const [askNow, setAskNow] = useState(false);
  // refs, not state, decide the next number: two quick taps between renders must still get 1 then 2
  const done = useRef<Record<number, number>>({});
  const counted = Object.keys(marked).length;
  const tap = (i: number) => {
    if (done.current[i] !== undefined) return; // already counted: count each one once
    const n = Object.keys(done.current).length + 1;
    done.current = { ...done.current, [i]: n };
    setMarked(done.current);
    if (spec.sayNumbers !== false) void speak(String(n));
  };
  const reset = () => {
    done.current = {};
    setMarked({});
    setAskNow(false);
  };
  const all = counted >= spec.count;
  return (
    <div className="widget-choice w-touch-count">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="visual v-pictures w-tc-pictures" data-counted={counted}>
        <PicturesSVG
          sets={[{ pic: spec.pic, count: spec.count, colour: spec.colour }]}
          layout={spec.layout ?? "scatter"}
          seed={spec.seed}
          marked={marked}
          onTap={tap}
          label={`pictures to count: tap each one`}
        />
      </div>
      <div className="w-tc-bar">
        <Button className="btn" disabled={!counted} onClick={reset}>
          Start again
        </Button>
        {!all && !askNow && (
          <Button className="btn" disabled={!counted} onClick={() => setAskNow(true)}>
            Done
          </Button>
        )}
      </div>
      {(all || askNow) && (
        <div className="w-tc-answer">
          <RespondArea spec={spec} onAnswer={onAnswer} />
        </div>
      )}
    </div>
  );
});
