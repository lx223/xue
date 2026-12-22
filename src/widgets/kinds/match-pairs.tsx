// Match each left card to a right card: tap one on the left, then its partner. Answer: [left, right] pairs.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";
import { CardFace, cardName, useSayCard } from "../CardFace";

const COLORS = ["#dbeafe", "#ffedd5", "#dcfce7", "#fae8ff", "#fef9c3", "#e0f2fe", "#fee2e2", "#ede9fe"];

export const widget = defineWidget("match-pairs", ({ spec, onAnswer }) => {
  const sayCard = useSayCard();
  const [pairs, setPairs] = useState<Record<string, string>>({}); // left → right
  const [held, setHeld] = useState<string | null>(null);
  const colorOf = (left: string) => COLORS[spec.left.findIndex((c) => c.value === left) % COLORS.length];
  const leftOfRight = (r: string) => Object.keys(pairs).find((l) => pairs[l] === r);
  const pickRight = (r: string) => {
    if (!held) {
      const l = leftOfRight(r);
      if (l) setPairs((p) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== l))); // tap a matched card to undo
      return;
    }
    setPairs((p) => {
      const next = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== r));
      return { ...next, [held]: r };
    });
    setHeld(null);
  };
  const done = spec.left.every((c) => pairs[c.value]);
  return (
    <div className="widget-choice">
      <VisualView visual={spec.show} />
      <div className="match-cols">
        <div className="match-col">
          {spec.left.map((c) => (
            <Button
              key={c.value}
              className={`btn btn-card ${held === c.value ? "held" : ""}`}
              style={pairs[c.value] ? { background: colorOf(c.value) } : undefined}
              aria-pressed={held === c.value}
              aria-label={cardName(c)}
              onClick={() => {
                sayCard(c);
                setHeld(held === c.value ? null : c.value);
              }}
            >
              <CardFace card={c} />
            </Button>
          ))}
        </div>
        <div className="match-col">
          {spec.right.map((c) => {
            const l = leftOfRight(c.value);
            return (
              <Button key={c.value} className="btn btn-card" aria-label={cardName(c)} style={l ? { background: colorOf(l) } : undefined} onClick={() => {
                  sayCard(c);
                  pickRight(c.value);
                }}>
                <CardFace card={c} />
              </Button>
            );
          })}
        </div>
      </div>
      <Button className="btn btn-go" disabled={!done} onClick={() => onAnswer(spec.left.map((c) => [c.value, pairs[c.value]] as [string, string]))}>
        Check ✓
      </Button>
    </div>
  );
});
