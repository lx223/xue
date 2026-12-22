// Type an algebraic expression ("3x + 2", "2(x − 1)", "x² + 5x + 6"). Graded by value at many points, plus the
// asked-for form: expanded, factorised or simplified (collected like terms).
// mode "solutions": several solutions ("x = 3 or x = −2", "x = ±√5", "none"); mode "inequality": "−2 ≤ x < 5".
import { parseInequality, parseSolutions } from "../../core/grader/solutions";
import { VisualView } from "../../visuals/views";
import { MathInput } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("algebra-entry", ({ spec, onAnswer }) => {
  const v = spec.vars[0];
  const mode = spec.mode ?? "expression";
  const keys =
    spec.keys ??
    (mode === "solutions"
      ? [v, "=", "or", "±", "√", "−", "/", "(", ")"]
      : mode === "inequality"
        ? [v, "<", ">", "≤", "≥", "or", "and", "−", "/"]
        : [...spec.vars, ...(spec.constants ?? []), "+", "−", "×", "÷", "(", ")", "²", "^", "√", "/"]);
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <MathInput
        equation={false}
        vars={spec.vars}
        parse={{ angle: spec.angle, constants: spec.constants }}
        validate={
          mode === "solutions" ? (t) => void parseSolutions(t, v, { angle: spec.angle }) : mode === "inequality" ? (t) => void parseInequality(t, v) : undefined
        }
        prefix={spec.prefix}
        keys={keys}
        placeholder={spec.placeholder ?? (mode === "solutions" ? `e.g. ${v} = 3 or ${v} = −2` : mode === "inequality" ? `e.g. −2 ≤ ${v} < 5` : undefined)}
        onSubmit={onAnswer}
      />
    </div>
  );
});
