// Sort cards into groups: tap a card, then tap a group (or drag it there). Answer: [card, group] pairs.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";
import type { Card } from "../../core/content/types";
import { CardFace, cardName, useSayCard } from "../CardFace";

export const widget = defineWidget("drag-sort", ({ spec, onAnswer }) => {
  const sayCard = useSayCard();
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [held, setHeld] = useState<string | null>(null);
  const put = (item: string, bucket: string) => {
    setPlaced((p) => ({ ...p, [item]: bucket }));
    setHeld(null);
  };
  const loose = spec.items.filter((c) => !placed[c.value]);
  const card = (c: Card) => (
    <Button
      key={c.value}
      className={`btn btn-card ${held === c.value ? "held" : ""}`}
      aria-pressed={held === c.value}
      draggable
      onDragStart={(e: React.DragEvent) => e.dataTransfer.setData("text/plain", c.value)}
      aria-label={cardName(c)}
      onClick={() => {
        sayCard(c);
        setHeld(held === c.value ? null : c.value);
      }}
    >
      <CardFace card={c} />
    </Button>
  );
  return (
    <div className="widget-choice">
      <VisualView visual={spec.show} />
      <div className="sort-loose">{loose.length ? loose.map(card) : <span className="widget-help">All sorted!</span>}</div>
      <div className="sort-buckets">
        {spec.buckets.map((b) => (
          <div
            key={b.value}
            className={`sort-bucket ${held ? "ready" : ""}`}
            role="button"
            tabIndex={0}
            aria-label={`put in ${cardName(b)}`}
            onClick={() => {
              sayCard(b);
              if (held) put(held, b.value);
            }}
            onKeyDown={(e) => e.key === "Enter" && held && put(held, b.value)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              put(e.dataTransfer.getData("text/plain"), b.value);
            }}
          >
            <div className="sort-bucket-label">
              <CardFace card={b} />
            </div>
            <div className="sort-bucket-cards">{spec.items.filter((c) => placed[c.value] === b.value).map(card)}</div>
          </div>
        ))}
      </div>
      <Button
        className="btn btn-go"
        disabled={loose.length > 0}
        onClick={() => onAnswer(spec.items.map((c) => [c.value, placed[c.value]] as [string, string]))}
      >
        Check ✓
      </Button>
    </div>
  );
});
