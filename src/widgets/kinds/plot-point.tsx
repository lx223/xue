// Plot one point (or `count` points, labelled A, B, …) on a coordinate grid. Answer: {x, y} or a list of points.
// `readout: false` (round 9, KS1 position work) never writes or says "(x, y)": the grid can be a plain square grid.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { GridInput, type Pt } from "../GridInput";
import { defineWidget } from "../types";

export const widget = defineWidget("plot-point", ({ spec, onAnswer }) => {
  const count = spec.count ?? 1;
  const [pts, setPts] = useState<Pt[]>([]);
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <GridInput grid={spec.grid} points={pts} onChange={setPts} snap={spec.snap ?? 1} max={count} labels={spec.labels ?? (count > 1 ? undefined : [])} coords={spec.readout !== false} />
      <p className="widget-help" aria-live="polite">
        {!pts.length
          ? "Tap the grid to place a point."
          : spec.readout === false
            ? `${pts.length} placed.` // KS1: no "(x, y)" — coordinates aren't taught yet
            : pts.map((p, i) => `${spec.labels?.[i] ?? (count > 1 ? String.fromCharCode(65 + i) : "")}(${p.x}, ${p.y})`).join("  ")}
      </p>
      <Button className="btn btn-go" disabled={pts.length !== count} onClick={() => onAnswer(count === 1 ? pts[0] : pts)}>
        Check ✓
      </Button>
    </div>
  );
});
