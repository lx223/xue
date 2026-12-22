// Tap the shape (or, with `multiple`, all the shapes) that fit. Labels are optional so they don't give the answer
// away; each tile still has an accessible name (label, alt, say, or "shape n"). Tiles are big tablet targets.
import { VisualView } from "../../visuals/views";
import { ChoiceList, MultiChoiceList } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("shape-pick", ({ spec, onAnswer }) => {
  const options = spec.shapes.map((s, i) => ({ ...s, alt: s.alt ?? (s.label === undefined && s.say === undefined ? `shape ${i + 1}` : undefined) }));
  const common = { options, readOptions: spec.readOptions, className: "w-shape-grid", tileClass: "w-shape-btn" };
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      {spec.multiple ? <MultiChoiceList {...common} onPick={onAnswer} /> : <ChoiceList {...common} onPick={onAnswer} />}
    </div>
  );
});
