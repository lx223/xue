// Write an equation or number sentence ("3 + 4 = 7", "2x + 1 = 9", "x = 4"). Typed or with symbol keys.
// Graded by meaning, not spelling: number sentences must be true and use the same numbers; equations with
// letters must have the same solutions.
import { VisualView } from "../../visuals/views";
import { MathInput } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("equation-entry", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    {spec.show && <VisualView visual={spec.show} />}
    <MathInput
      equation
      vars={spec.vars}
      parse={{ angle: spec.angle }}
      keys={spec.keys ?? [...(spec.vars ?? []), "+", "−", "×", "÷", "=", "(", ")"]}
      placeholder={spec.placeholder}
      onSubmit={onAnswer}
    />
  </div>
));
