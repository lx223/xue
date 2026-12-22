// Tap words (or sentences, or author-marked segments) in a passage to highlight them.
// One tab stop for the passage; arrow keys move between units, Space/Enter toggles.
// Answer: unit index ("3"), or a list of indices with `multiple`.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { splitText } from "../../core/content/text";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("highlight-text", ({ spec, onAnswer }) => {
  const { pieces, units } = splitText(spec.text, spec.unit, spec.punctuation);
  const [on, setOn] = useState<number[]>([]);
  const [focus, setFocus] = useState(0);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  const toggle = (u: number) => setOn((xs) => (xs.includes(u) ? xs.filter((x) => x !== u) : spec.multiple ? [...xs, u] : [u]));
  const go = (u: number) => {
    const n = Math.max(0, Math.min(units.length - 1, u));
    setFocus(n);
    refs.current[n]?.focus();
  };
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <p className={`visual v-passage w-highlight w-highlight-${spec.unit ?? "word"}`} role="group" aria-label="passage: tap to highlight">
        {pieces.map((p, i) =>
          p.unit === undefined ? (
            <span key={i}>{p.text}</span>
          ) : (
            <span
              key={i}
              ref={(el) => void (refs.current[p.unit!] = el)}
              role="checkbox"
              aria-checked={on.includes(p.unit)}
              tabIndex={p.unit === focus ? 0 : -1}
              className={`w-hl ${on.includes(p.unit) ? "on" : ""}`}
              onClick={() => {
                setFocus(p.unit!);
                toggle(p.unit!);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowDown") go(p.unit! + 1);
                else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(p.unit! - 1);
                else if (e.key === "Home") go(0);
                else if (e.key === "End") go(units.length - 1);
                else if (e.key === " " || e.key === "Enter") toggle(p.unit!);
                else return;
                e.preventDefault();
              }}
            >
              {p.text}
            </span>
          ),
        )}
      </p>
      <Button className="btn btn-go" disabled={!on.length} onClick={() => onAnswer(spec.multiple ? [...on].sort((a, b) => a - b).map(String) : String(on[0]))}>
        Check ✓
      </Button>
    </div>
  );
});
