// Select all that apply. Answer: the chosen option values (order doesn't matter). Spoken options say themselves on tap.
import { VisualView } from "../../visuals/views";
import { MultiChoiceList } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("multi-choice", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    <VisualView visual={spec.show} />
    <MultiChoiceList options={spec.options} readOptions={spec.readOptions} onPick={onAnswer} />
  </div>
));
