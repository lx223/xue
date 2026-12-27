// Label a diagram: tap a label, then the spot it belongs to (or the spot first, then the label).
// Spots are positioned in % of the picture. Spare labels are allowed. Answer: [spot, label] pairs.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("label-diagram", ({ spec, onAnswer }) => {
  const [placed, setPlaced] = useState<Record<string, string>>(() => Object.fromEntries(spec.start ?? [])); // target → label
  const [held, setHeld] = useState<{ label?: string; target?: string }>({});
  const labelOf = (v: string) => spec.labels.find((l) => l.value === v)?.label ?? v;
  const put = (target: string, label: string) => {
    setPlaced((p) => {
      const next = Object.fromEntries(Object.entries(p).filter(([, l]) => l !== label));
      return { ...next, [target]: label };
    });
    setHeld({});
  };
  const usedLabels = new Set(Object.values(placed));
  const done = spec.targets.every((t) => placed[t.value]);
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="w-diagram">
        <VisualView visual={spec.base} />
        {spec.targets.map((t, i) => (
          <button
            key={t.value}
            type="button"
            className={`w-spot ${held.target === t.value ? "held" : ""} ${placed[t.value] ? "filled" : ""} ${t.x > 60 ? "left" : ""}`}
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
            aria-label={placed[t.value] ? `spot ${i + 1}: ${labelOf(placed[t.value])}` : `spot ${i + 1}, empty`}
            aria-pressed={held.target === t.value}
            onClick={() => (held.label ? put(t.value, held.label) : setHeld(held.target === t.value ? {} : { target: t.value }))}
          >
            <span className="w-spot-dot">{i + 1}</span>
            {placed[t.value] && <span className="w-spot-label">{labelOf(placed[t.value])}</span>}
          </button>
        ))}
      </div>
      <div className="choices" role="group" aria-label="labels">
        {spec.labels.map((l) => (
          <Button
            key={l.value}
            className={`btn btn-card ${held.label === l.value ? "held" : ""} ${usedLabels.has(l.value) ? "w-used" : ""}`}
            aria-pressed={held.label === l.value}
            onClick={() => (held.target ? put(held.target, l.value) : setHeld(held.label === l.value ? {} : { label: l.value }))}
          >
            {l.label}
          </Button>
        ))}
      </div>
      <p className="widget-help">{held.label ? `Now tap where "${labelOf(held.label)}" goes.` : held.target ? "Now tap its label." : "Tap a label, then its spot."}</p>
      <Button className="btn btn-go" disabled={!done} onClick={() => onAnswer(spec.targets.map((t) => [t.value, placed[t.value]] as [string, string]))}>
        Check ✓
      </Button>
    </div>
  );
});
