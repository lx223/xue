// Build a number from (hundreds,) tens and ones, or act out a calculation on blocks already on the mat (start + exchange).
// The number itself is NOT shown — the child has to think in place value.
// Steppers are UI SDK NumberInputs (hold to repeat, arrow keys), styled big for small hands.
import { Button } from "@ui-sdk/react/button";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { useState } from "react";
import { ChartSVG } from "../visuals/views";

type Place = "hundred" | "ten" | "one";

function Stepper({ label, value, onChange, min, max }: { label: Place; value: number; onChange: (n: number) => void; min: number; max: number }) {
  return (
    <NumberInput value={value} onValueChange={(n) => onChange(Math.max(min, Math.min(max, n ?? min)))} min={min} max={max} className={`build-row ${label}s`}>
      <NumberInputGroup className="build-stepper">
        <NumberInputDecrement className="btn btn-round" aria-label={`remove a ${label}`} disabled={value <= min}>
          −
        </NumberInputDecrement>
        <NumberInputControl className="build-count" aria-label={`${label}s`} inputMode="none" />
        <NumberInputIncrement className="btn btn-round" aria-label={`add a ${label}`} disabled={value >= max}>
          +
        </NumberInputIncrement>
      </NumberInputGroup>
      <span className="build-label">{label}s</span>
    </NumberInput>
  );
}

export type Blocks = { hundreds: number; tens: number; ones: number };
const MAX = { hundreds: 9, tens: 19, ones: 19 };
export const toBlocks = (b: number | { hundreds?: number; tens: number; ones: number } | undefined): Blocks =>
  b === undefined
    ? { hundreds: 0, tens: 0, ones: 0 }
    : typeof b === "number"
      ? { hundreds: Math.floor(b / 100), tens: Math.floor((b % 100) / 10), ones: b % 10 }
      : { hundreds: b.hundreds ?? 0, tens: b.tens, ones: b.ones };

/** Exchanges that keep the value: break a bigger block into ten smaller ones, or make one from ten. Pure, for tests. */
export function exchange(b: Blocks, move: "break-ten" | "make-ten" | "break-hundred" | "make-hundred"): Blocks | undefined {
  const n = { ...b };
  if (move === "break-ten") (n.tens -= 1), (n.ones += 10);
  if (move === "make-ten") (n.tens += 1), (n.ones -= 10);
  if (move === "break-hundred") (n.hundreds -= 1), (n.tens += 10);
  if (move === "make-hundred") (n.hundreds += 1), (n.tens -= 10);
  return n.hundreds >= 0 && n.tens >= 0 && n.ones >= 0 && n.hundreds <= MAX.hundreds && n.tens <= MAX.tens && n.ones <= MAX.ones ? n : undefined;
}

export interface BuildProps {
  target: number;
  hundreds?: boolean;
  start?: number | { hundreds?: number; tens: number; ones: number };
  exchange?: boolean;
  only?: "add" | "remove";
  answer?: "value" | "blocks";
  onSubmit: (a: number | Blocks) => void;
}

/**
 * The mat starts empty, or with `start` blocks. Steppers add/remove blocks (only one way with `only`); exchange
 * buttons break a ten into ten ones and make a ten from ten ones (and the same for hundreds), keeping the value.
 * Submits the total, or the blocks themselves with answer "blocks".
 */
export function BuildWidget({ onSubmit, hundreds: withHundreds = false, start, exchange: canExchange, only, answer = "value" }: BuildProps) {
  const first = toBlocks(start);
  const [b, setB] = useState<Blocks>(first);
  const showH = withHundreds || first.hundreds > 0;
  const swaps = canExchange ?? start !== undefined;
  // "remove": a count can't go above what it was before the child's last exchange, so blocks are only ever taken away.
  const [ceil, setCeil] = useState<Blocks>(first);
  const lo = (k: Place) => (only === "add" ? Math.min(first[`${k}s`], b[`${k}s`]) : 0);
  const hi = (k: Place) => (only === "remove" ? ceil[`${k}s`] : MAX[`${k}s`]);
  const set = (k: Place) => (n: number) => {
    const next = { ...b, [`${k}s`]: n };
    setB(next);
    if (only === "remove") setCeil({ ...ceil, [`${k}s`]: Math.min(ceil[`${k}s`], n) });
  };
  const doSwap = (m: Parameters<typeof exchange>[1]) => {
    const n = exchange(b, m);
    if (!n) return;
    setB(n);
    setCeil(n);
  };
  const Swap = ({ m, label }: { m: Parameters<typeof exchange>[1]; label: string }) => (
    <Button className="btn btn-swap" disabled={!exchange(b, m)} onClick={() => doSwap(m)}>
      {label}
    </Button>
  );
  const changed = b.hundreds !== first.hundreds || b.tens !== first.tens || b.ones !== first.ones;
  return (
    <div className="build-widget">
      <div className={`build-chart ${showH ? "wide" : ""}`}>
        <ChartSVG hundreds={showH ? b.hundreds : undefined} tens={b.tens} ones={b.ones} />
      </div>
      <div className="build-controls">
        {showH && <Stepper label="hundred" value={b.hundreds} onChange={set("hundred")} min={lo("hundred")} max={hi("hundred")} />}
        <Stepper label="ten" value={b.tens} onChange={set("ten")} min={lo("ten")} max={hi("ten")} />
        <Stepper label="one" value={b.ones} onChange={set("one")} min={lo("one")} max={hi("one")} />
        {swaps && (
          <div className="build-swaps" role="group" aria-label="exchange blocks">
            <Swap m="break-ten" label="1 ten → 10 ones" />
            <Swap m="make-ten" label="10 ones → 1 ten" />
            {showH && <Swap m="break-hundred" label="1 hundred → 10 tens" />}
            {showH && <Swap m="make-hundred" label="10 tens → 1 hundred" />}
          </div>
        )}
        <Button
          className="btn btn-go"
          disabled={start === undefined ? b.hundreds + b.tens + b.ones === 0 : !changed}
          onClick={() => onSubmit(answer === "blocks" ? (showH || b.hundreds ? b : { hundreds: 0, tens: b.tens, ones: b.ones }) : b.hundreds * 100 + b.tens * 10 + b.ones)}
        >
          Done ✓
        </Button>
      </div>
    </div>
  );
}
