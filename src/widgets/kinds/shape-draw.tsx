// Draw a shape on a grid by tapping its corners in order (the shape closes itself), or an open path when
// `closed` is false. Answer: the corners. Graded exactly, up to translation, as congruent, or by properties
// (sides, area, perimeter) — see the polygon check.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { GridInput, type Pt } from "../GridInput";
import { defineWidget } from "../types";

export const widget = defineWidget("shape-draw", ({ spec, onAnswer }) => {
  const [pts, setPts] = useState<Pt[]>([]);
  const closed = spec.closed !== false;
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <GridInput grid={spec.grid} points={pts} onChange={setPts} max={spec.maxPoints ?? 12} snap={spec.snap} draw={closed ? "polygon" : "path"} />
      <p className="widget-help">Tap the corners in order. Tap a corner again to remove it.</p>
      <div className="choices">
        <Button className="btn btn-soft" disabled={!pts.length} onClick={() => setPts((p) => p.slice(0, -1))}>
          Undo
        </Button>
        <Button className="btn btn-soft" disabled={!pts.length} onClick={() => setPts([])}>
          Clear
        </Button>
        <Button className="btn btn-go" disabled={pts.length < (closed ? 3 : 2)} onClick={() => onAnswer(pts)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
