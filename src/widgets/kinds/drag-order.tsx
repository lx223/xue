// Put cards in order. Tap a card, then tap where it should go (works on tablets without fiddly dragging);
// pointer-drag also works. Answer: the card values in the child's order.
import { speak } from "../../ui/speech";
import type { OrderEnd } from "../../core/content/types";
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";
import { CardFace, cardName, useSayCard } from "../CardFace";

/** An end label ("smallest", "largest"): tap to hear it (round 9) — a pre-reader needs to know which end is which. */
function End({ end }: { end: OrderEnd }) {
  const label = typeof end === "string" ? end : end.label;
  const say = typeof end === "string" ? end : (end.say ?? end.label);
  return (
    <button type="button" className="order-end" aria-label={`${label} (plays sound)`} onClick={() => void speak(say)}>
      <span aria-hidden>🔊</span> {label}
    </button>
  );
}

export const widget = defineWidget("drag-order", ({ spec, onAnswer }) => {
  const sayCard = useSayCard();
  const [order, setOrder] = useState(spec.items.map((c) => c.value));
  const [held, setHeld] = useState<number | null>(null);
  const byValue = (v: string) => spec.items.find((c) => c.value === v) ?? { value: v };
  const label = (v: string) => cardName(byValue(v));
  const moveTo = (from: number, to: number) =>
    setOrder((o) => {
      const next = [...o];
      const [x] = next.splice(from, 1);
      next.splice(to, 0, x);
      return next;
    });
  const tap = (i: number) => {
    if (held === null) setHeld(i);
    else {
      if (held !== i) moveTo(held, i);
      setHeld(null);
    }
  };
  return (
    <div className="widget-choice">
      <VisualView visual={spec.show} />
      <div className="order-row">
        {spec.ends && <End end={spec.ends[0]} />}
        {order.map((v, i) => (
          <Button
            key={v}
            className={`btn btn-card ${held === i ? "held" : ""}`}
            aria-pressed={held === i}
            aria-label={`${label(v)}, position ${i + 1}`}
            draggable
            onDragStart={(e: React.DragEvent) => e.dataTransfer.setData("text/plain", String(i))}
            onDragOver={(e: React.DragEvent) => e.preventDefault()}
            onDrop={(e: React.DragEvent) => {
              e.preventDefault();
              moveTo(Number(e.dataTransfer.getData("text/plain")), i);
              setHeld(null);
            }}
            onClick={() => {
              sayCard(byValue(v));
              tap(i);
            }}
          >
            <CardFace card={byValue(v)} />
          </Button>
        ))}
        {spec.ends && <End end={spec.ends[1]} />}
      </div>
      <p className="widget-help">{held === null ? "Tap a card, then tap where it goes." : `Now tap where ${label(order[held])} goes.`}</p>
      <Button className="btn btn-go" onClick={() => onAnswer(order)}>
        Check ✓
      </Button>
    </div>
  );
});
