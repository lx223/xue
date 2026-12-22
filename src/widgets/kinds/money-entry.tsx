// Type an amount of money. "£" (default): pounds with a point (3.45 → 345p); "p": whole pence; "£p" (round 8, Y3):
// pounds and pence in two boxes, "£ [3] and [45] p", no decimal point. Answer: pence, so £3.45, 345p and
// £3 and 45p grade the same and there's no floating-point drift.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { VisualView } from "../../visuals/views";
import { useKeys } from "../keys";
import { Keypad } from "../NumberPad";
import { defineWidget } from "../types";

/** Typed text → pence, or undefined if incomplete. Pounds allow at most two decimal places. */
export function toPence(text: string, unit: "£" | "p"): number | undefined {
  if (!text || text.endsWith(".")) return undefined;
  if (unit === "p") return /^\d+$/.test(text) ? Number(text) : undefined;
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return undefined;
  return Math.round(Number(text) * 100);
}

export function pressMoney(x: string, k: string, unit: "£" | "p"): string {
  if (k === ".") return unit === "p" || x.includes(".") ? x : `${x || "0"}.`;
  if (/\.\d\d$/.test(x)) return x; // two decimal places max
  if (x.replace(".", "").length >= 6) return x;
  if (x === "0") return k;
  return x + k;
}

/** "£p" boxes → pence: pence must be 0–99; an empty box counts as 0, but not both. */
export function poundsAndPence(pounds: string, pence: string): number | undefined {
  if (!pounds && !pence) return undefined;
  const p = pence ? Number(pence) : 0;
  if (p > 99) return undefined;
  return (pounds ? Number(pounds) : 0) * 100 + p;
}

function PoundsAndPence({ onAnswer }: { onAnswer: (pence: number) => void }) {
  const [box, setBoxState] = useState<"£" | "p">("£");
  // a ref as well as state: keys typed straight after switching box must land in the new box
  const boxRef = useRef<"£" | "p">("£");
  const setBox = (b: "£" | "p" | ((x: "£" | "p") => "£" | "p")) => {
    boxRef.current = typeof b === "function" ? b(boxRef.current) : b;
    setBoxState(boxRef.current);
  };
  const [v, setV] = useState({ "£": "", p: "" });
  const pence = poundsAndPence(v["£"], v.p);
  const key = (k: string) => {
    const b = boxRef.current;
    setV((x) => {
      const cur = x[b];
      if (cur.length >= (b === "p" ? 2 : 4)) return x;
      return { ...x, [b]: cur === "0" ? k : cur + k };
    });
  };
  const del = () => {
    const b = boxRef.current;
    setV((x) => ({ ...x, [b]: x[b].slice(0, -1) }));
  };
  useKeys((e) => {
    if (/^\d$/.test(e.key)) key(e.key);
    else if (e.key === "Backspace") del();
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "." || e.key === " ") setBox((b) => (b === "£" ? "p" : "£"));
    else if (e.key === "Enter" && pence !== undefined) onAnswer(pence);
    else return;
    e.preventDefault();
  });
  const field = (b: "£" | "p") => (
    <Button className={`answer-box w-money-box ${v[b] ? "" : "empty"} ${box === b ? "active" : ""}`} aria-label={b === "£" ? `pounds: ${v[b] || "empty"}` : `pence: ${v[b] || "empty"}`} aria-pressed={box === b} onClick={() => setBox(b)}>
      {v[b] || "?"}
    </Button>
  );
  return (
    <>
      <div className="w-money-and" aria-live="polite">
        <span className="w-money-unit">£</span>
        {field("£")}
        <span className="w-money-word">and</span>
        {field("p")}
        <span className="w-money-unit">p</span>
      </div>
      <Keypad onKey={key} onDelete={del} />
      <Button className="btn btn-go" disabled={pence === undefined} onClick={() => pence !== undefined && onAnswer(pence)}>
        Check ✓
      </Button>
    </>
  );
}

function DecimalMoney({ unit, onAnswer }: { unit: "£" | "p"; onAnswer: (pence: number) => void }) {
  const [v, setV] = useState("");
  const pence = toPence(v, unit);
  const key = (k: string) => setV((x) => pressMoney(x, k, unit));
  useKeys((e) => {
    if (/^\d$/.test(e.key) || e.key === ".") key(e.key);
    else if (e.key === "Backspace") setV((x) => x.slice(0, -1));
    else if (e.key === "Enter" && pence !== undefined) onAnswer(pence);
    else return;
    e.preventDefault();
  });
  return (
    <>
      <output className={`answer-box ${v ? "" : "empty"}`} aria-live="polite">
        {unit === "£" && <span className="w-money-unit">£</span>}
        {v || "?"}
        {unit === "p" && <span className="w-money-unit">p</span>}
      </output>
      <Keypad extra={unit === "£" ? ["."] : []} onKey={key} onDelete={() => setV((x) => x.slice(0, -1))} />
      <Button className="btn btn-go" disabled={pence === undefined} onClick={() => pence !== undefined && onAnswer(pence)}>
        Check ✓
      </Button>
    </>
  );
}

export const widget = defineWidget("money-entry", ({ spec, onAnswer }) => (
  <div className="widget-split">
    {spec.show && <VisualView visual={spec.show} />}
    <div className="answer-pad">{spec.unit === "£p" ? <PoundsAndPence onAnswer={onAnswer} /> : <DecimalMoney unit={spec.unit ?? "£"} onAnswer={onAnswer} />}</div>
  </div>
));
