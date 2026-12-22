// What a draggable/matchable card shows: a picture (any src/visuals representation), text, or both.
import { createContext, useContext } from "react";
import type { Card } from "../core/content/types";
import { speak } from "../ui/speech";
import { VisualView } from "../visuals/views";

export const cardName = (c: Card) => c.label ?? c.alt ?? c.say ?? c.visual?.kind.replace(/_/g, " ") ?? c.value;

/** Pre-readers hear a card when they tap it (cards with `say`). */
export const sayCard = (c: Card | undefined) => {
  if (c?.say) void speak(c.say);
};

/** Round 9: in primary widgets (R–Y6) every card with words is spoken on tap — its `say`, else its label — so a
 * child who can't read it yet can still sort, order and match. Secondary widgets speak only cards with `say`. */
export const SpeakTiles = createContext(false);

/** The tap-to-hear function for cards in this widget. */
export function useSayCard() {
  const all = useContext(SpeakTiles);
  return (c: Card | undefined) => {
    const t = c?.say ?? (all ? c?.label : undefined);
    if (t) void speak(t);
  };
}

/** The same for word tiles (sentence-build): their text, in primary widgets. */
export function useSayTile() {
  const all = useContext(SpeakTiles);
  return (t: string) => {
    if (all && t.trim()) void speak(t);
  };
}

export function CardFace({ card }: { card: Card }) {
  if (!card.visual) return <>{card.label ?? card.value}</>;
  return (
    <span className="card-face">
      <span className="card-visual">
        <VisualView visual={card.visual} />
      </span>
      {card.label && <span className="card-label">{card.label}</span>}
    </span>
  );
}
