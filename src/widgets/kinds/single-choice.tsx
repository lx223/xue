// Tap one option. Options may be pictures with no text; with spoken options (`say`) a tap selects and says the
// option and "Check" answers, so pre-readers can listen first.
import { VisualView } from "../../visuals/views";
import { ChoiceList } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("single-choice", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    <VisualView visual={spec.show} />
    <ChoiceList options={spec.options} readOptions={spec.readOptions} onPick={onAnswer} />
  </div>
));
