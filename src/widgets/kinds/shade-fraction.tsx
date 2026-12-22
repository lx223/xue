// Shade parts of a shape to show a fraction. Tap (or Space/Enter on) a part to shade or unshade it.
// Answer: {n: shaded parts, d: all parts}; graded by value (6/8 shows 3/4) unless the spec says exact.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { FractionShapeSVG } from "../../visuals/fractions";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("shade-fraction", ({ spec, onAnswer }) => {
  const preset = spec.preset ?? [];
  const [on, setOn] = useState<number[]>(preset);
  const toggle = (i: number) => setOn((xs) => (xs.includes(i) ? xs.filter((x) => x !== i) : [...xs, i]));
  const shape = spec.shape ?? "rect";
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <div className={`visual v-fraction v-fraction-${shape} w-shade`}>
        <FractionShapeSVG shape={shape} parts={spec.parts} rows={spec.rows} shaded={on} onToggle={toggle} locked={preset} />
      </div>
      <p className="widget-help" aria-live="polite">
        {on.length} of {spec.parts} parts shaded
      </p>
      <div className="choices">
        <Button className="btn btn-soft" disabled={on.length === preset.length} onClick={() => setOn(preset)}>
          Clear
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer({ n: on.length, d: spec.parts })}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
