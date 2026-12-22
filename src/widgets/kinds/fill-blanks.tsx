// Fill the gaps in a sentence or number sentence: "{0} + {1} = 10". Answer: one entry per blank.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("fill-blanks", ({ spec, onAnswer }) => {
  const [vals, setVals] = useState<string[]>(spec.blanks.map(() => ""));
  const pieces = spec.text.split(/(\{\d+\})/);
  const ready = vals.every((v) => v.trim() !== "");
  const submit = () =>
    onAnswer(vals.map((v, i) => (spec.blanks[i].input === "number" && v.trim() !== "" && !isNaN(Number(v)) ? Number(v) : v)));
  return (
    <div className="widget-choice">
      <VisualView visual={spec.show} />
      <form
        className="fill-blanks"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) submit();
        }}
      >
        <p className="fill-text">
          {pieces.map((p, i) => {
            const m = /^\{(\d+)\}$/.exec(p);
            if (!m) return <span key={i}>{p}</span>;
            const b = Number(m[1]);
            return (
              <input
                key={i}
                className="blank-input"
                inputMode={spec.blanks[b]?.input === "number" ? "numeric" : "text"}
                aria-label={`blank ${b + 1}`}
                value={vals[b] ?? ""}
                size={spec.blanks[b]?.input === "number" ? 3 : 8}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(e) => setVals((vs) => vs.map((x, j) => (j === b ? e.target.value : x)))}
              />
            );
          })}
        </p>
        <Button className="btn btn-go" type="submit" disabled={!ready}>
          Check ✓
        </Button>
      </form>
    </div>
  );
});
