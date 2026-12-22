import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { useKeys } from "./keys";

interface KeypadProps {
  onKey: (d: string) => void;
  onDelete: () => void;
  extra?: string[];
  children?: React.ReactNode;
}

/** 0–9 keypad. `extra` keys (e.g. "−", ".") fill the bottom-right slot and a further row; without them, `children` go there. */
export function Keypad({ onKey, onDelete, extra = [], children = <span /> }: KeypadProps) {
  return (
    <div className="keypad">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
        <Button key={d} className="key" onClick={() => onKey(d)}>
          {d}
        </Button>
      ))}
      <Button className="key key-del" onClick={onDelete} aria-label="delete">
        ⌫
      </Button>
      <Button className="key" onClick={() => onKey("0")}>
        0
      </Button>
      {extra.length ? (
        extra.map((k) => (
          <Button key={k} className="key" onClick={() => onKey(k)} aria-label={k === "−" ? "minus" : k === "." ? "point" : k}>
            {k}
          </Button>
        ))
      ) : (
        children
      )}
    </div>
  );
}

export const DEFAULT_MAX_DIGITS = 6;

/** Apply one key press to the typed text, respecting the digit cap, one leading minus and one decimal point. */
export function pressKey(x: string, d: string, maxDigits = DEFAULT_MAX_DIGITS): string {
  if (d === "−") return x.startsWith("-") ? x.slice(1) : `-${x}`;
  if (d === ".") return x.includes(".") ? x : `${x.replace(/^-$/, "-0") || "0"}.`;
  const digits = x.replace(/[^0-9]/g, "").length;
  if (digits >= maxDigits) return x;
  if (x === "0") return d;
  if (x === "-0") return `-${d}`;
  return x + d;
}

/** Type a number. Up to `maxDigits` digits (default 6); optional minus and decimal point. */
export function NumberPad({
  onSubmit,
  maxDigits = DEFAULT_MAX_DIGITS,
  allowNegative = false,
  allowDecimal = false,
  unit,
}: {
  onSubmit: (n: number) => void;
  maxDigits?: number;
  allowNegative?: boolean;
  allowDecimal?: boolean;
  unit?: string;
}) {
  const [v, setV] = useState("");
  const extra = [...(allowNegative ? ["−"] : []), ...(allowDecimal ? ["."] : [])];
  const value = Number(v);
  const ready = v !== "" && v !== "-" && !v.endsWith(".") && Number.isFinite(value);
  useKeys((e) => {
    if (/^\d$/.test(e.key)) setV((x) => pressKey(x, e.key, maxDigits));
    else if ((e.key === "-" || e.key === "−") && allowNegative) setV((x) => pressKey(x, "−", maxDigits));
    else if ((e.key === "." || e.key === ",") && allowDecimal) setV((x) => pressKey(x, ".", maxDigits));
    else if (e.key === "Backspace") setV((x) => x.slice(0, -1));
    else if (e.key === "Enter" && ready) onSubmit(value);
    else return;
    e.preventDefault();
  });
  return (
    <div className="answer-pad">
      <output className={`answer-box ${v ? "" : "empty"}`} aria-live="polite">
        {v ? v.replace("-", "−") : "?"}
        {unit && <small>{unit}</small>}
      </output>
      <Keypad extra={extra} onKey={(d) => setV((x) => pressKey(x, d, maxDigits))} onDelete={() => setV((x) => x.slice(0, -1))} />
      <Button className="btn btn-go" disabled={!ready} onClick={() => onSubmit(value)}>
        Check ✓
      </Button>
    </div>
  );
}

/** Two boxes: how many tens, how many ones. Tap a box to type into it. */
export function TensOnesInput({ onSubmit }: { onSubmit: (v: { tens: number; ones: number }) => void }) {
  const [tens, setTens] = useState("");
  const [ones, setOnes] = useState("");
  const [focus, setFocus] = useState<"tens" | "ones">("tens");
  const set = focus === "tens" ? setTens : setOnes;
  return (
    <div className="answer-pad">
      <div className="to-boxes">
        <Button className={`answer-box tens ${focus === "tens" ? "focus" : ""}`} aria-pressed={focus === "tens"} onClick={() => setFocus("tens")}>
          {tens || "?"}
          <small>tens</small>
        </Button>
        <Button className={`answer-box ones ${focus === "ones" ? "focus" : ""}`} aria-pressed={focus === "ones"} onClick={() => setFocus("ones")}>
          {ones || "?"}
          <small>ones</small>
        </Button>
      </div>
      <Keypad
        onKey={(d) => {
          set((x) => (x.length < 2 ? (x === "0" ? d : x + d) : x));
          if (focus === "tens") setFocus("ones");
        }}
        onDelete={() => set((x) => x.slice(0, -1))}
      />
      <Button className="btn btn-go" disabled={!tens || !ones} onClick={() => onSubmit({ tens: Number(tens), ones: Number(ones) })}>
        Check ✓
      </Button>
    </div>
  );
}
