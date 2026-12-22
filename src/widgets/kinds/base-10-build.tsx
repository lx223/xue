import { BuildWidget } from "../BuildWidget";
import { defineWidget } from "../types";

export const widget = defineWidget("base-10-build", ({ spec, onAnswer }) => (
  <BuildWidget
    target={spec.target}
    hundreds={spec.hundreds ?? spec.target >= 100}
    start={spec.start}
    exchange={spec.exchange}
    only={spec.only}
    answer={spec.answer}
    onSubmit={onAnswer}
  />
));
