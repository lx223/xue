// Make an array: tap a cell to make the array that size (rows × columns), or use the steppers / arrow keys.
// Answer: {rows, cols}; by default 4 × 3 also counts for 3 × 4 (set orientation "exact" to require rows first).
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { Stepper } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("array-build", ({ spec, onAnswer }) => {
  const R = spec.maxRows ?? 10;
  const Cc = spec.maxCols ?? 10;
  const [rows, setRows] = useState(0);
  const [cols, setCols] = useState(0);
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="widget-split">
        <div className="w-array" style={{ gridTemplateColumns: `repeat(${Cc}, 1fr)` }} role="grid" aria-label={`array, ${rows} rows of ${cols}`}>
          {Array.from({ length: R * Cc }, (_, i) => {
            const r = Math.floor(i / Cc);
            const c = i % Cc;
            const on = r < rows && c < cols;
            return (
              <button
                key={i}
                type="button"
                className={`w-array-cell ${on ? "on" : ""}`}
                aria-label={`${r + 1} rows of ${c + 1}`}
                tabIndex={-1}
                onClick={() => {
                  setRows(r + 1);
                  setCols(c + 1);
                }}
              />
            );
          })}
        </div>
        <div className="w-array-controls">
          <label className="w-step-label">Rows</label>
          <Stepper label="rows" value={rows} max={R} onChange={setRows} />
          <label className="w-step-label">Columns</label>
          <Stepper label="columns" value={cols} max={Cc} onChange={setCols} />
          <p className="widget-help" aria-live="polite">
            {rows} rows of {cols}
          </p>
          <Button className="btn btn-go" disabled={!rows || !cols} onClick={() => onAnswer({ rows, cols })}>
            Check ✓
          </Button>
        </div>
      </div>
    </div>
  );
});
