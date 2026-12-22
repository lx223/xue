// Make tally marks: + adds a mark (every fifth crosses the gate), − takes one away. One row or several.
// Answer: the count (one row) or one count per row.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { TallyMarks } from "../../visuals/charts";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("tally", ({ spec, onAnswer }) => {
  const [counts, setCounts] = useState(spec.rows.map((r) => r.start ?? 0));
  const set = (i: number, d: number) => setCounts((cs) => cs.map((c, j) => (j === i ? Math.max(spec.rows[i].start ?? 0, Math.min(100, c + d)) : c)));
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="visual w-tally">
        {spec.rows.map((r, i) => (
          <div key={r.label} className="w-tally-row">
            <span className="w-tally-label">{r.label}</span>
            <span className="w-tally-marks">
              <TallyMarks n={counts[i]} h={44} />
            </span>
            <Button className="btn btn-round" aria-label={`take a mark off ${r.label}`} disabled={counts[i] <= (r.start ?? 0)} onClick={() => set(i, -1)}>
              −
            </Button>
            <Button className="btn btn-round" aria-label={`add a mark to ${r.label}`} onClick={() => set(i, 1)}>
              +
            </Button>
          </div>
        ))}
      </div>
      <Button className="btn btn-go" onClick={() => onAnswer(spec.rows.length === 1 ? counts[0] : counts)}>
        Check ✓
      </Button>
    </div>
  );
});
