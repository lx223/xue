// Written method (round 8): the calculation laid out the UK way with empty answer boxes. The child taps a box (or
// uses the arrow keys) and types digits; column methods move left after each digit, division moves right. With
// `working`, the working rows (long multiplication's rows, long division's take-aways) are boxes too.
// Answer: the number the answer boxes spell ("q r n" for a division with a remainder). On Check each box shows ✓ or
// ✗ for a moment (MARK_MS) before the answer goes in, so the child sees which column went wrong.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useMemo, useRef, useState } from "react";
import { answerBoxes, digitMarks, inputLayout, readAnswer, writtenLayout } from "../../core/items/written";
import { columnName, WrittenSVG } from "../../visuals/written";
import { VisualView } from "../../visuals/views";
import { useKeys } from "../keys";
import { Keypad } from "../NumberPad";
import { defineWidget } from "../types";

/** How long the per-digit marks show before the answer is submitted. */
export const MARK_MS = 1400;

export const widget = defineWidget("written-method", ({ spec, onAnswer }) => {
  const layout = useMemo(() => inputLayout(writtenLayout(spec.method, spec.a, spec.b)), [spec.method, spec.a, spec.b]);
  const isDiv = spec.method === "short-div" || spec.method === "long-div";
  // typing order: row by row (working rows before the answer for multiplication), right to left in columns
  const boxes = useMemo(() => {
    const bs = answerBoxes(layout, spec.working);
    const rank = (b: (typeof bs)[number]) => (isDiv ? b.r : b.kind === "answer" ? 1000 : b.r) * 100 + (isDiv || b.kind === "rem" ? b.c : -b.c);
    return [...bs].sort((p, q) => rank(p) - rank(q));
  }, [layout, spec.working, isDiv]);
  const key = (b: { r: number; c: number }) => `${b.r}:${b.c}`;
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [at, setAtState] = useState(0);
  // the active box lives in a ref too, so fast typing (several keys before a re-render) fills box after box
  const atRef = useRef(0);
  const setAt = (i: number | ((x: number) => number)) => {
    atRef.current = typeof i === "function" ? i(atRef.current) : i;
    setAtState(atRef.current);
  };
  const [marks, setMarks] = useState<Record<string, boolean> | undefined>();
  const value = readAnswer(layout, typed);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const checking = marks !== undefined && timer.current !== undefined;

  const type = (d: string) => {
    const b = boxes[atRef.current];
    if (!b || checking) return;
    setTyped((t) => ({ ...t, [key(b)]: d }));
    setMarks(undefined);
    setAt((i) => Math.min(boxes.length - 1, i + 1));
  };
  const del = () => {
    const i = atRef.current;
    const b = boxes[i];
    if (!b || checking) return;
    if (typed[key(b)]) setTyped((t) => ({ ...t, [key(b)]: "" }));
    else if (i > 0) {
      const p = boxes[i - 1];
      setTyped((t) => ({ ...t, [key(p)]: "" }));
      setAt(i - 1);
    }
    setMarks(undefined);
  };
  const submit = () => {
    if (value === undefined || checking) return;
    timer.current = setTimeout(() => onAnswer(value), MARK_MS);
    setMarks(digitMarks(layout, typed, spec.working));
  };
  useKeys((e) => {
    if (/^\d$/.test(e.key)) type(e.key);
    else if (e.key === "Backspace") del();
    else if (e.key === "ArrowLeft") setAt((i) => (isDiv ? Math.max(0, i - 1) : Math.min(boxes.length - 1, i + 1)));
    else if (e.key === "ArrowRight") setAt((i) => (isDiv ? Math.min(boxes.length - 1, i + 1) : Math.max(0, i - 1)));
    else if (e.key === "Enter") submit();
    else return;
    e.preventDefault();
  });

  const rowName = (b: (typeof boxes)[number]) => (b.kind === "rem" ? "remainder" : b.kind === "work" ? `working row ${b.r}` : "answer");
  return (
    <div className="widget-split w-written">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="visual v-written v-written-input">
        <WrittenSVG
          layout={layout}
          upTo={0}
          boxes={boxes.map((b, i) => ({
            r: b.r,
            c: b.c,
            value: typed[key(b)] ?? "",
            active: i === at,
            mark: marks?.[key(b)],
            label: `${rowName(b)}${b.kind === "rem" ? "" : `, ${columnName(layout, b.c)}`}: ${typed[key(b)] || "empty"}${marks?.[key(b)] === true ? ", right" : marks?.[key(b)] === false ? ", not right" : ""}`,
            onTap: () => setAt(i),
          }))}
        />
      </div>
      <div className="answer-pad">
        <Keypad onKey={type} onDelete={del} />
        <Button className="btn btn-go" disabled={value === undefined || checking} onClick={submit}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
