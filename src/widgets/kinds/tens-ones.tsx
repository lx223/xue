import { VisualView } from "../../visuals/views";
import { TensOnesInput } from "../NumberPad";
import { defineWidget } from "../types";

export const widget = defineWidget("tens-ones", ({ spec, onAnswer }) => (
  <div className="widget-split">
    <VisualView visual={spec.show} />
    <TensOnesInput onSubmit={onAnswer} />
  </div>
));
