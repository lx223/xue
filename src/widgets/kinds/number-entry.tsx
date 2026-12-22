import { VisualView } from "../../visuals/views";
import { NumberPad } from "../NumberPad";
import { defineWidget } from "../types";

export const widget = defineWidget("number-entry", ({ spec, onAnswer }) => (
  <div className="widget-split">
    <VisualView visual={spec.show} />
    <NumberPad onSubmit={onAnswer} maxDigits={spec.maxDigits} allowNegative={spec.allowNegative} allowDecimal={spec.allowDecimal} unit={spec.unit} />
  </div>
));
