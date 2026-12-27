// Draw a graph by plotting points. mode "line" (default): plot two or more points and the straight line through
// them is drawn; graded by whether every point is on the expected line. mode "points": plot the data points
// (joined left to right when `join`), graded as a set. Answer: the points.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { GridInput, type Pt } from "../GridInput";
import { defineWidget } from "../types";

export const widget = defineWidget("graph-draw", ({ spec, onAnswer }) => {
  const mode = spec.mode ?? "line";
  const [pts, setPts] = useState<Pt[]>(spec.start ?? []);
  const need = mode === "points" ? (spec.count ?? 2) : 2;
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <GridInput grid={spec.grid} points={pts} onChange={setPts} snap={spec.snap ?? 1} snapY={spec.snapY} max={mode === "points" ? (spec.count ?? 20) : 8} draw={mode === "line" ? "line" : spec.join ? "graph" : "points"} labels={[]} />
      <p className="widget-help" aria-live="polite">
        {mode === "line" ? "Plot at least two points on the line." : `Plot ${spec.count ? spec.count : "the"} points.`} {pts.length ? `(${pts.length} placed)` : ""}
      </p>
      <div className="choices">
        <Button className="btn btn-soft" disabled={!pts.length} onClick={() => setPts((p) => p.slice(0, -1))}>
          Undo
        </Button>
        <Button className="btn btn-go" disabled={pts.length < need} onClick={() => onAnswer(pts)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
