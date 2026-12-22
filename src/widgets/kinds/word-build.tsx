// Build a word from letter or grapheme tiles ("sh", "i", "p"), optionally into a fixed number of slots.
// Answer: the tiles in order; graded as the spelled word (use a "list" check to insist on graphemes).
import { VisualView } from "../../visuals/views";
import { TileBuilder } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("word-build", ({ spec, onAnswer }) => (
  <div className="widget-choice">
    {spec.show && <VisualView visual={spec.show} />}
    <TileBuilder tiles={spec.tiles} slots={spec.slots} joiner="word" onSubmit={onAnswer} />
  </div>
));
