// Fill the blanks in a bar model (unknown parts or totals). Answer: one entry per blank, in reading order
// (each bar's total first if blank, then its parts left to right).
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { barBlanks } from "../../core/content/widget-specs";
import { BarModelView } from "../../visuals/barmodel";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("bar-model", ({ spec, onAnswer }) => {
  const n = barBlanks(spec.bars);
  const [vals, setVals] = useState<string[]>(() => Array.from({ length: n }, () => ""));
  const numeric = spec.input !== "text";
  const ready = vals.every((v) => v.trim() !== "");
  return (
    <form
      className="widget-choice"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onAnswer(vals.map((v) => (numeric && !isNaN(Number(v)) ? Number(v) : v.trim())));
      }}
    >
      {spec.show && <VisualView visual={spec.show} />}
      <BarModelView
        bars={spec.bars}
        blank={(k) => (
          <input
            className="blank-input w-bar-input"
            inputMode={numeric ? "decimal" : "text"}
            aria-label={`missing number ${k + 1}`}
            value={vals[k]}
            size={4}
            onChange={(e) => setVals((vs) => vs.map((x, j) => (j === k ? e.target.value : x)))}
          />
        )}
      />
      <Button className="btn btn-go" type="submit" disabled={!ready}>
        Check ✓
      </Button>
    </form>
  );
});
