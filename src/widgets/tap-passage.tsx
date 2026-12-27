// A passage whose words or sentences can be tapped. One tab stop for the whole passage; arrow keys move between them, and
// Space or Enter taps.
import { type ReactNode, useRef, useState } from "react";
import type { TextPiece } from "../core/content/text";

export function TapPassage({ pieces, label, className, isOn, onTap, look, after }: {
  pieces: TextPiece[];
  label: string;
  className: string;
  isOn: (unit: number) => boolean;
  onTap: (unit: number) => void;
  /** How a marked piece looks: its `data-look`. */
  look?: (unit: number) => string | undefined;
  /** What to draw just after a piece. */
  after?: (unit: number) => ReactNode;
}) {
  const [focus, setFocus] = useState(0);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  const last = pieces.filter((p) => p.unit !== undefined).length - 1;
  const go = (u: number) => {
    const n = Math.max(0, Math.min(last, u));
    setFocus(n);
    refs.current[n]?.focus();
  };
  return (
    <p className={`visual v-passage w-highlight ${className}`} role="group" aria-label={label}>
      {pieces.map((p, i) =>
        p.unit === undefined ? (
          <span key={i}>{p.text}</span>
        ) : (
          <span
            key={i}
            ref={(el) => void (refs.current[p.unit!] = el)}
            role="checkbox"
            aria-checked={isOn(p.unit)}
            tabIndex={p.unit === focus ? 0 : -1}
            className={`w-hl ${isOn(p.unit) ? "on" : ""}`}
            data-look={look?.(p.unit)}
            onClick={() => {
              setFocus(p.unit!);
              onTap(p.unit!);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") go(p.unit! + 1);
              else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(p.unit! - 1);
              else if (e.key === "Home") go(0);
              else if (e.key === "End") go(last);
              else if (e.key === " " || e.key === "Enter") onTap(p.unit!);
              else return;
              e.preventDefault();
            }}
          >
            {p.text}
            {after?.(p.unit)}
          </span>
        ),
      )}
    </p>
  );
}
