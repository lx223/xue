// A sign to type on, and the keys of a keyboard below it. A real keyboard works too. The caret is always at the end.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useEffectEvent, useState } from "react";
import { ROWS, rubOut, type as typeIn, type TypeWork } from "../../core/making/typing";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("typing", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<TypeWork>(spec.start);
  const [shift, setShift] = useState(false);
  const [last, setLast] = useState<string>(); // the key that lights up
  const press = (key: string, next: TypeWork) => {
    setWork(next);
    setLast(key);
    setShift(false);
    onWork?.(next);
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = e.target instanceof HTMLElement && !!e.target.closest("button, a, input");
    if (/^[a-z]$/i.test(e.key)) press(e.key.toLowerCase(), typeIn(work, e.key));
    else if (e.key === "Backspace") press("delete", rubOut(work));
    else if (e.key === " " && !onButton) press("space", typeIn(work, " "));
    else if (e.key === "Enter" && !onButton) press("enter", typeIn(work, "\n"));
    else return;
    e.preventDefault(); // a space would scroll the page
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const key = (name: string, label: React.ReactNode, onPress: () => void, extra?: { className?: string; "aria-pressed"?: boolean }) => (
    // keeping the focus where it is lets a child go on typing on a real keyboard after a tap
    <button key={name} type="button" aria-label={name} data-lit={last === name || undefined} onPointerDown={(e) => e.preventDefault()} onClick={onPress} {...extra}>
      {label}
    </button>
  );

  return (
    <div className="widget-choice ty">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="ty-sign" role="img" aria-label={work.text ? `the sign says: ${work.text}` : "the sign is empty"}>
        {work.text}
        <i className="ty-caret" key={work.text} />
      </div>
      <div className="ty-keys" role="group" aria-label="keyboard">
        {ROWS.map((row, i) => (
          <div key={row} className="ty-row">
            {i === 2 && key("shift", "⇧ shift", () => setShift(!shift), { className: "ty-wide", "aria-pressed": shift })}
            {[...row].map((c) => key(c, shift ? c.toUpperCase() : c, () => press(c, typeIn(work, shift ? c.toUpperCase() : c))))}
            {i === 2 && key("delete", "⌫ delete", () => press("delete", rubOut(work)), { className: "ty-wide" })}
          </div>
        ))}
        <div className="ty-row">
          {key("space", "space bar", () => press("space", typeIn(work, " ")), { className: "ty-space" })}
          {key("enter", "enter ↵", () => press("enter", typeIn(work, "\n")), { className: "ty-enter" })}
        </div>
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
