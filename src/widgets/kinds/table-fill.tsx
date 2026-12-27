// Fill the blank cells (null) of a table. Answer: one entry per blank, reading order (row by row).
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { tableBlanks } from "../../core/content/widget-specs";
import { TableView } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("table-fill", ({ spec, onAnswer }) => {
  const n = tableBlanks(spec.rows);
  const [vals, setVals] = useState<string[]>(() => Array.from({ length: n }, (_, i) => String(spec.start?.[i] ?? "")));
  const numeric = spec.input !== "text";
  const ready = vals.every((v) => v.trim() !== "");
  const submit = () => onAnswer(vals.map((v) => (numeric && v.trim() !== "" && !isNaN(Number(v.replace(/,/g, ""))) ? Number(v.replace(/,/g, "")) : v.trim())));
  const colName = (c: number) => (spec.header ? String(spec.header[c]) : `column ${c + 1}`);
  return (
    <form
      className="widget-choice"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) submit();
      }}
    >
      {spec.show && <VisualView visual={spec.show} />}
      <TableView
        header={spec.header}
        rows={spec.rows}
        caption={spec.caption}
        cell={(k, r, c) => (
          <input
            className="blank-input w-cell-input"
            inputMode={numeric ? "decimal" : "text"}
            aria-label={`row ${r + 1}, ${colName(c)}`}
            value={vals[k]}
            size={numeric ? 4 : 8}
            autoCapitalize="off"
            autoCorrect="off"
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
