// Read a graph (line graph, coordinate grid with lines or points, conversion graph) and answer.
import { VisualView } from "../../visuals/views";
import { ReadLayout } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("graph-read", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    {spec.show && <VisualView visual={spec.show} />}
    <ReadLayout spec={spec} onAnswer={onAnswer} visual={<VisualView visual={spec.graph} />} />
  </div>
));
