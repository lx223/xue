// Build a sentence from word cards (tap in order; tap a placed card to take it back). Extra cards can be
// distractors. Answer: the cards in order; graded as the joined sentence (accept lists other good orders).
import { VisualView } from "../../visuals/views";
import { TileBuilder } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("sentence-build", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    {spec.show && <VisualView visual={spec.show} />}
    <TileBuilder tiles={spec.cards} joiner="sentence" onSubmit={onAnswer} />
  </div>
));
