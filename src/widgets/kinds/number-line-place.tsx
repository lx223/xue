// Tap the number line to place a marker (snaps to `step`). Answer: the number; items may allow a tolerance.
// Fraction mode (`denominator`, round 8): ticks every 1/denominator, fraction labels and readout (or none with
// `readout: false`); the answer is the point as a fraction n/d, graded by value (2/4 = 1/2; 1 1/2 = 3/2).
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { asFraction } from "../../core/content/line-values";
import { NumberLineSVG, VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("number-line-place", ({ spec, onAnswer }) => {
  const [v, setV] = useState<number | undefined>(undefined);
  const submit = () => v !== undefined && onAnswer(spec.denominator ? asFraction(v, spec.denominator) : v);
  return (
    <div className="widget-choice">
      <VisualView visual={spec.show} />
      <div className="visual visual-line visual-line-big">
        <NumberLineSVG min={spec.min} max={spec.max} step={spec.step} labelEvery={spec.labelEvery} denominator={spec.denominator} mixed={spec.mixed} readout={spec.readout} unmarked={spec.unmarked} placed={v} onPick={setV} />
      </div>
      <Button className="btn btn-go" disabled={v === undefined} onClick={submit}>
        Check ✓
      </Button>
    </div>
  );
});
