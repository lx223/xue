// Read a measuring instrument (ruler, scale, jug, thermometer, protractor) and give the reading.
import { VisualView } from "../../visuals/views";
import { ReadLayout } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("measure-read", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    {spec.show && <VisualView visual={spec.show} />}
    <ReadLayout spec={spec} onAnswer={onAnswer} visual={<VisualView visual={spec.instrument} />} />
  </div>
));
