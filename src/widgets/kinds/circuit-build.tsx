// A circuit kit: one loop with places in it. Tap a part and then a place (or the other way round), or drag it there, and
// the circuit does what a real one would. Tapping a switch presses it. Things tried in the gap are written down, so the
// child has their own results to look back at.
import { Button } from "@ui-sdk/react/button";
import { type PointerEvent, useRef, useState } from "react";
import { type Circuit, flip, flowIn, place, type Slot, slotFor, type TrayPiece, whatHappens, withLoop } from "../../core/circuit/circuit";
import { isThing, type Thing, thingClass, THINGS } from "../../core/things";
import { BOARD, CircuitBoard, PartPicture, placesFor } from "../../visuals/circuit";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const TRAY_NAMES: Partial<Record<TrayPiece, string>> = { gap: "take out" };
const nameOf = (p: TrayPiece) => TRAY_NAMES[p] ?? p;
const SLOT_NAMES: Partial<Record<Slot, string>> = { gap: "a gap", "cell-back": "cell, turned round", "switch-open": "switch, open", "switch-closed": "switch, closed" };
/** Further than this, a press is a drag. */
const DRAG_FROM = 8;

export const widget = defineWidget("circuit-build", ({ spec, onAnswer, onWork }) => {
  const { tray, symbols } = spec;
  const [circuit, setCircuit] = useState<Circuit>(() => withLoop(spec.start, spec.start.loop));
  const [past, setPast] = useState<Circuit[]>([]);
  const [held, setHeld] = useState<TrayPiece>(); // the part waiting for a place
  const [picked, setPicked] = useState<number>(); // the place waiting for a part
  const [drag, setDrag] = useState<{ piece: TrayPiece; x: number; y: number; over?: number }>();
  const pressed = useRef<{ piece: TrayPiece; x: number; y: number }>(undefined);
  const dragged = useRef(false);
  const { loop, tested = [] } = circuit;
  const places = placesFor(loop.length);

  const change = (next: Circuit, before = [...past, circuit]) => {
    setPast(before);
    setCircuit(next);
    setHeld(undefined);
    setPicked(undefined);
    onWork?.(next);
  };
  /** Take back the last change, but not what was found out. */
  const undo = () => {
    const last = past.at(-1);
    if (last) change({ ...last, tested }, past.slice(0, -1));
  };
  const canTurn = (x: Slot) => x.startsWith("switch") || (!!spec.turn && x.startsWith("cell"));

  const tapPlace = (i: number) => {
    if (held) return change(place(circuit, i, slotFor(held)));
    if (canTurn(loop[i])) return change(flip(circuit, i));
    if (tray.length) setPicked(picked === i ? undefined : i);
  };
  const tapPart = (p: TrayPiece) => {
    if (dragged.current) return void (dragged.current = false); // the end of a drag, not a tap
    if (picked !== undefined) return change(place(circuit, picked, slotFor(p)));
    setHeld(held === p ? undefined : p);
  };

  const placeUnder = (e: PointerEvent) => {
    const at = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-slot]")?.dataset.slot;
    return at === undefined ? undefined : Number(at);
  };
  const press = (e: PointerEvent, piece: TrayPiece) => {
    pressed.current = { piece, x: e.clientX, y: e.clientY };
    dragged.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const from = pressed.current;
    if (!from || (!drag && Math.hypot(e.clientX - from.x, e.clientY - from.y) < DRAG_FROM)) return;
    dragged.current = true;
    setDrag({ piece: from.piece, x: e.clientX, y: e.clientY, over: placeUnder(e) });
  };
  const drop = (e: PointerEvent) => {
    pressed.current = undefined;
    if (!drag) return;
    setDrag(undefined);
    const at = placeUnder(e);
    if (at !== undefined) change(place(circuit, at, slotFor(drag.piece)));
  };
  const letGo = () => {
    pressed.current = undefined;
    setDrag(undefined);
  };

  const help = held ? `Now tap a place for the ${nameOf(held) === "take out" ? "gap" : held}.` : picked !== undefined ? "Now tap a part to go there." : "";

  return (
    <div className="widget-choice ck">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="ck-board" role="group" aria-label="your circuit" data-held={held || drag ? true : undefined}>
        <CircuitBoard loop={loop} symbols={symbols} />
        {places.map((p, i) => (
          <button
            key={i}
            type="button"
            className="ck-place"
            data-slot={i}
            data-piece={loop[i]}
            data-over={drag?.over === i || undefined}
            aria-pressed={picked === i}
            aria-label={`place ${i + 1}: ${SLOT_NAMES[loop[i]] ?? loop[i]}`}
            style={{ left: `${(p.x / BOARD.w) * 100}%`, top: `${(p.y / BOARD.h) * 100}%` }}
            onClick={() => tapPlace(i)}
          />
        ))}
      </div>
      <p className="ck-says" aria-live="polite">
        {whatHappens(loop)}
      </p>
      {tray.length > 0 && (
        <div className="ck-tray" role="group" aria-label="parts to use">
          {tray.map((p) => (
            <button
              key={p}
              type="button"
              className="ck-part"
              aria-label={nameOf(p)}
              aria-pressed={held === p}
              onPointerDown={(e) => press(e, p)}
              onPointerMove={move}
              onPointerUp={drop}
              onPointerCancel={letGo}
              onClick={() => tapPart(p)}
            >
              <PartPicture piece={slotFor(p)} symbols={symbols} />
              {!symbols && <span>{nameOf(p)}</span>}
            </button>
          ))}
        </div>
      )}
      {tray.some((p) => isThing(p)) && <Results tested={tested} />}
      <p className="widget-help ck-help" aria-live="polite">
        {help}
      </p>
      <div className="ck-go w-check">
        <Button className="btn btn-soft" aria-label="undo" disabled={!past.length} onClick={undo}>
          ↶
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(circuit)}>
          Check ✓
        </Button>
      </div>
      {drag && (
        <span className="ck-drag" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <PartPicture piece={slotFor(drag.piece)} symbols={symbols} />
        </span>
      )}
    </div>
  );
});

/** What the child has found out so far. */
function Results({ tested }: { tested: Thing[] }) {
  const lights = (t: Thing) => flowIn([t, "cell", "bulb"]).share > 0;
  return (
    <div className="ck-results" role="group" aria-label="your results">
      {[true, false].map((lit) => (
        <div key={String(lit)} data-lit={lit}>
          <b>{lit ? "It works" : "It's off"}</b>
          <ul>
            {tested.filter((t) => lights(t) === lit).map((t) => (
              <li key={t}>
                <img className={thingClass(t)} src={iconUrl(THINGS[t].icon)} alt="" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
