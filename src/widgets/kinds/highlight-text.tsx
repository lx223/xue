// Tap words (or sentences, or author-marked segments) in a passage to highlight them.
// Answer: unit index ("3"), or a list of indices with `multiple`.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { splitText } from "../../core/content/text";
import { VisualView } from "../../visuals/views";
import { TapPassage } from "../tap-passage";
import { defineWidget } from "../types";

export const widget = defineWidget("highlight-text", ({ spec, onAnswer }) => {
  const { pieces } = splitText(spec.text, spec.unit, spec.punctuation);
  const [on, setOn] = useState<number[]>([]);
  const toggle = (u: number) => setOn((xs) => (xs.includes(u) ? xs.filter((x) => x !== u) : spec.multiple ? [...xs, u] : [u]));
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <TapPassage pieces={pieces} label="passage: tap to highlight" className={`w-highlight-${spec.unit ?? "word"}`} isOn={(u) => on.includes(u)} onTap={toggle} />
      <Button className="btn btn-go" disabled={!on.length} onClick={() => onAnswer(spec.multiple ? [...on].sort((a, b) => a - b).map(String) : String(on[0]))}>
        Check ✓
      </Button>
    </div>
  );
});
