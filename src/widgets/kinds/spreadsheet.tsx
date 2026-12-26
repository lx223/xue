// A small spreadsheet. Tap a cell to see what is really in it, then type with the keys on the screen or a real keyboard.
// While a formula is being typed, tapping a cell puts its name in, as in a real spreadsheet.
import { Button } from "@ui-sdk/react/button";
import { type KeyboardEvent, useState } from "react";
import { isFormula, nameOf, OOPS, put, rawAt, valueAt, uses } from "../../core/sheet/sheet";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const KEYS = ["7", "8", "9", "+", "-", "back", "4", "5", "6", "*", "/", "SUM(", "1", "2", "3", "0", "=", "enter"];
const LOOKS: Record<string, string> = { "*": "×", "/": "÷", "-": "−", "SUM(": "SUM", back: "⌫", enter: "✓" };
const SAYS: Record<string, string> = { "*": "times", "/": "divided by", "-": "minus", "+": "plus", "=": "equals", back: "rub out", enter: "put it in the cell" };
/** Can a cell's name come next in the formula? */
const wantsCell = (text: string) => /[=+\-*/(:]$/.test(text);

export const widget = defineWidget("spreadsheet", ({ spec, onAnswer, onWork }) => {
  const [cells, setCells] = useState(spec.start.cells);
  const [at, setAt] = useState("A1"); // finding the cell to change is part of it
  const [draft, setDraft] = useState<string>(); // what is being typed, until it goes in the cell
  const [changed, setChanged] = useState<string[]>([]);
  const typing = draft ?? rawAt(cells, at) ?? "";
  const locked = !spec.edit.includes(at);

  const enter = (then = at) => {
    setAt(then);
    setDraft(undefined);
    if (draft === undefined || draft === rawAt(cells, at)) return cells;
    // be kind: finish a SUM that was left open
    const text = draft.trim();
    const next = put(cells, at, isFormula(text) && text.split("(").length > text.split(")").length ? `${text})` : text);
    const names = cells.flatMap((r, i) => r.map((_, j) => nameOf(i, j)));
    setChanged(names.filter((n) => valueAt(cells, n) !== valueAt(next, n)));
    setCells(next);
    onWork?.({ cells: next });
    return next;
  };
  const press = (key: string) => {
    if (key === "enter") return void enter();
    if (locked) return;
    if (key === "back") return setDraft(typing.slice(0, -1));
    setDraft((draft ?? (key === "=" || /\d/.test(key) ? "" : typing)) + key); // a new number or formula takes the place of the old one
  };
  const tapCell = (name: string) => {
    if (draft === undefined || !isFormula(draft) || name === at) return void (name === at && draft !== undefined ? undefined : enter(name));
    if (wantsCell(draft)) return setDraft(draft + name);
    if (/SUM\([A-Z]\d+$/.test(draft)) return setDraft(`${draft}:${name})`);
    enter(name);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (move) {
      e.preventDefault();
      const [r, c] = [Number(at.slice(1)) - 1 + move[0], at.charCodeAt(0) - 65 + move[1]];
      if (cells[r]?.[c] !== undefined) enter(nameOf(r, c));
      return;
    }
    const inKey = (e.target as Element).closest(".sh-keys, .w-check"); // there, Enter and space press the button
    if (e.key === "Backspace") press("back");
    else if (e.key === "Enter" && !inKey) press("enter");
    else if (e.key === "Escape") setDraft(undefined);
    else if (/^[\d=+\-*/().:a-z]$/i.test(e.key)) press(e.key.toUpperCase());
    else return;
    e.preventDefault();
  };
  const used = isFormula(typing) ? uses(typing) : [];

  return (
    <div className="widget-choice sh" onKeyDown={onKeyDown}>
      {spec.show && <VisualView visual={spec.show} />}
      <div className="sh-main">
        <div className="sh-bar">
          <b>{at}</b>
          <output aria-label={`in cell ${at}`} aria-live="polite" data-typing={draft !== undefined || undefined}>
            {typing}
          </output>
          
        </div>
        <table className="sh-grid">
          <thead>
            <tr>
              <td />
              {cells[0].map((_, j) => (
                <th key={j} scope="col">
                  {nameOf(0, j)[0]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cells.map((r, i) => (
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                {r.map((raw, j) => {
                  const name = nameOf(i, j);
                  const value = valueAt(cells, name);
                  const text = name === at && draft !== undefined ? draft : value === undefined ? "" : String(value).replace("-", "−");
                  return (
                    <td key={j}>
                      <button
                        type="button"
                        aria-label={`${name}: ${text || "empty"}`}
                        aria-pressed={name === at}
                        data-number={typeof value === "number" || undefined}
                        data-formula={isFormula(raw) || undefined}
                        data-edit={spec.edit.includes(name) || undefined}
                        data-used={(name !== at && used.includes(name)) || undefined}
                        data-oops={value === OOPS || undefined}
                        data-changed={changed.includes(name) || undefined}
                        onAnimationEnd={() => setChanged([])}
                        onClick={() => tapCell(name)}
                      >
                        {text}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sh-keys" role="group" aria-label="keys">
        {KEYS.map((k) => (
          <button key={k} type="button" className={k === "enter" ? "sh-enter" : undefined} aria-label={SAYS[k]} disabled={locked && k !== "enter"} onClick={() => press(k)}>
            {LOOKS[k] ?? k}
          </button>
        ))}
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer({ cells: enter() })}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
