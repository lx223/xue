// Read the number an arrow points to on a number line. Answer: a number (or an option value).
import { NumberLineSVG, VisualView } from "../../visuals/views";
import { ReadLayout } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("number-line-read", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    {spec.show && <VisualView visual={spec.show} />}
    <ReadLayout
      spec={spec}
      onAnswer={onAnswer}
      visual={
        <div className="visual visual-line visual-line-big w-wide">
          <NumberLineSVG min={spec.line.min} max={spec.line.max} step={spec.line.step} labelEvery={spec.line.labelEvery} marks={spec.line.marks} arrow={spec.line.arrow} denominator={spec.line.denominator} mixed={spec.line.mixed} unmarked={spec.line.unmarked} />
        </div>
      }
    />
  </div>
));
