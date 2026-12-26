// A balance scale. Put things on the pans by finger, or tap a thing and then a side, and see which side goes down.
// Or solve an equation on it: whatever is done to one side has to be done to the other, or it tips.
import { Button } from "@ui-sdk/react/button";
import { type MouseEvent, type PointerEvent, useRef, useState } from "react";
import { act, type BalanceWork, type Move, putOn, type Side, SIDES, sideSays, signOf, takeOff, type Thing, tips } from "../../core/making/balance";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const MOVE_NAMES: Record<Move, string> = { take: "Take off", add: "Add", share: "Share by", times: "Times by" };
const nameOf = (t: Thing) => (t.picture ? t.picture.replaceAll("-", " ") : t.cube ? "cube" : t.letter ? `box ${t.letter}` : String(t.weighs));

export const widget = defineWidget("balance-scale", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<BalanceWork>(spec.start);
  const [before, setBefore] = useState<BalanceWork[]>([]); // for Undo
  const [held, setHeld] = useState<string>(); // picked up, and waiting for a side
  const [drag, setDrag] = useState<{ id: string; x: number; y: number }>();
  const from = useRef<{ x: number; y: number }>(undefined); // where the finger went down
  const dragged = useRef(false);
  const scale = useRef<HTMLDivElement>(null);
  const things = new Map(spec.things.map((t) => [t.id, t]));
  const by = tips(spec, work);
  const total = spec.things.reduce((sum, t) => sum + t.weighs * Math.max(1, ...SIDES.map((x) => Math.abs(work[x][t.id] ?? 0))), 0);
  const tilt = Math.sign(by) * -(by && 5 + 9 * Math.min(1, (3 * Math.abs(by)) / total)); // in degrees; even a little can be seen
  const down = by > 0 ? "left" : by < 0 ? "right" : undefined;
  const bare = !spec.solve && !SIDES.some((x) => Object.values(work[x]).some(Boolean)); // nothing on it yet
  const open = SIDES.filter((x) => x !== spec.fixed);

  const change = (next: BalanceWork) => {
    if (next === work) return;
    setBefore([...before, work]);
    setWork(next);
    onWork?.(next);
  };
  const put = (id: string, side: Side) => {
    change(putOn(spec, work, id, side));
    if (!things.get(id)!.many) setHeld(undefined);
  };
  const tap = (id: string) => {
    if (dragged.current) return; // the end of a drag is a click too
    if (open.length === 1) put(id, open[0]);
    else setHeld(held === id ? undefined : id);
  };
  const pull = (e: PointerEvent, id: string) => {
    const at = from.current;
    if (!at || (!dragged.current && Math.hypot(e.clientX - at.x, e.clientY - at.y) < 8)) return;
    dragged.current = true;
    setDrag({ id, x: e.clientX, y: e.clientY });
  };
  const drop = (e: PointerEvent, id: string) => {
    from.current = undefined;
    if (!dragged.current) return;
    setDrag(undefined);
    const box = scale.current!.getBoundingClientRect();
    if (e.clientY > box.bottom || e.clientY < box.top - 40 || e.clientX < box.left - 20 || e.clientX > box.right + 20) return;
    const side: Side = e.clientX < box.left + box.width / 2 ? "left" : "right";
    if (side !== spec.fixed) put(id, side);
  };

  return (
    <div className="widget-choice bs">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="bs-scale" ref={scale} data-down={down}>
        <svg viewBox="0 0 400 74" role="img" aria-label={down ? `the ${down} side is down` : "the scale is level"}>
          <path className="bs-foot" d="M200 22 L222 66 L178 66Z M150 66 H250 V73 H150Z" />
          <g className="bs-beam" style={{ transform: `rotate(${tilt}deg)` }}><rect x={92} y={17} width={216} height={10} rx={5} /></g>
          <circle cx={200} cy={22} r={9} />
        </svg>
        {SIDES.map((side, i) => (
          <div key={side} className="bs-pan" role="group" aria-label={`${side} side`} style={{ transform: `translateY(${27 * Math.sin((tilt * Math.PI) / 180) * (i ? 1 : -1)}cqw)` }}>
            <div className="bs-pile">
              {spec.things.map((t) => {
                const n = work[side][t.id] ?? 0;
                if (!n) return null;
                const look = <Pile thing={t} count={n} solving={!!spec.solve} cut={spec.cut} />;
                return spec.shelf?.includes(t.id) && spec.fixed !== side
                  ? <Button key={t.id} className="bs-on" aria-label={`take ${nameOf(t)} off the ${side} side`} onClick={() => change(takeOff(work, t.id, side))}>{look}</Button>
                  : <span key={t.id} className="bs-on">{look}</span>;
              })}
            </div>
            <i />
            {held && open.includes(side) && <Button className="bs-here" aria-label={`put it on the ${side} side`} onClick={() => put(held, side)} />}
          </div>
        ))}
      </div>
      {spec.sentence && (
        <p className="bs-says" aria-live="polite">
          <span>{sideSays(spec, "left", work)}</span> <b data-level={(!by && !bare) || undefined}>{bare ? "?" : signOf(spec, work)}</b> <span>{sideSays(spec, "right", work)}</span>
        </p>
      )}
      {spec.shelf && (
        <div className="bs-shelf" role="group" aria-label="shelf">
          {spec.shelf.map((id) => {
            const t = things.get(id)!;
            const gone = !t.many && SIDES.some((x) => work[x][id]);
            return (
              <Button
                key={id}
                className="bs-thing"
                aria-label={nameOf(t)}
                aria-pressed={open.length > 1 ? held === id : undefined}
                disabled={gone}
                data-gone={gone || undefined}
                onPointerDown={(e: PointerEvent<HTMLButtonElement>) => (e.currentTarget.setPointerCapture(e.pointerId), (dragged.current = false), (from.current = { x: e.clientX, y: e.clientY }))}
                onPointerMove={(e: PointerEvent) => pull(e, id)}
                onPointerUp={(e: PointerEvent) => drop(e, id)}
                onPointerCancel={() => (setDrag(undefined), (from.current = undefined))}
                onClick={(e: MouseEvent) => (e.detail || (dragged.current = false), tap(id))}
              >
                <Pile thing={t} count={1} />
              </Button>
            );
          })}
        </div>
      )}
      {drag && <span className="bs-drag" style={{ left: drag.x, top: drag.y }}><Pile thing={things.get(drag.id)!} count={1} /></span>}
      {spec.solve && <Solve moves={spec.solve} letter={spec.letters ? spec.things.find((t) => t.letter)!.letter : undefined} go={(move, n, sides) => {
        const next = act(spec, work, move, n, sides);
        if (next) change(next);
        return !!next;
      }} />}
      <div className="w-check">
        {before.length > 0 && <Button className="btn btn-soft" onClick={() => (setWork(before.at(-1)!), onWork?.(before.at(-1)!), setBefore(before.slice(0, -1)))}>Undo</Button>}
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** What is done to the equation: which move, by how much, and to which sides. */
function Solve({ moves, letter, go }: { moves: Move[]; letter?: string; go: (move: Move, by: number | "letter", sides: readonly Side[]) => boolean }) {
  const [move, setMove] = useState(moves[0]);
  const [n, setN] = useState(1);
  const [whole, setWhole] = useState(false); // the letter itself
  const [no, setNo] = useState<string>();
  const letters = letter && (move === "take" || move === "add");
  const by = letters && whole ? "letter" : n;
  const to = (sides: readonly Side[]) => setNo(go(move, by, sides) ? undefined : move === "share" ? `That won't share into ${n} equal parts.` : "That's too much for this scale.");
  const set = <T,>(f: (x: T) => void) => (x: T) => (setNo(undefined), f(x));
  return (
    <div className="bs-solve">
      <div className="bs-moves" role="group" aria-label="what to do">
        {moves.map((m) => <Button key={m} className="btn btn-soft" aria-pressed={m === move} onClick={() => set(setMove)(m)}>{MOVE_NAMES[m]}</Button>)}
      </div>
      <div className="bs-by" role="group" aria-label="how much">
        <Button className="btn btn-soft" aria-label="less" disabled={n < 2} onClick={() => (setWhole(false), set(setN)(n - 1))}>−</Button>
        <b aria-live="polite" data-off={by === "letter" || undefined}>{n}</b>
        <Button className="btn btn-soft" aria-label="more" disabled={n > 11} onClick={() => (setWhole(false), set(setN)(n + 1))}>+</Button>
        {letters && <Button className="btn btn-soft" aria-pressed={whole} onClick={() => set(setWhole)(!whole)}>{letter}</Button>}
      </div>
      <div className="bs-sides" role="group" aria-label="where">
        <Button className="btn btn-soft" onClick={() => to(["left"])}>Left</Button>
        <Button className="btn btn-soft" onClick={() => to(SIDES)}>Both sides</Button>
        <Button className="btn btn-soft" onClick={() => to(["right"])}>Right</Button>
      </div>
      {no && <p role="status">{no}</p>}
    </div>
  );
}

function Pile({ thing: t, count, solving, cut }: { thing: Thing; count: number; solving?: boolean; cut?: number }) {
  if (t.picture || t.cube) {
    return <span className="bs-pics" data-few={count === 1 || undefined}>{Array.from({ length: count }, (_, i) => (t.cube ? <i key={i} /> : <img key={i} src={iconUrl(t.picture!)} alt="" draggable={false} />))}</span>;
  }
  if (count < 0) return <span className="bs-balloon">{t.letter ? `−${count < -1 ? -count / (cut ?? 1) : ""}${t.letter}` : `−${-count * t.weighs}`}</span>;
  if (t.letter) {
    const parts = cut && count % cut ? count : count / (cut ?? 1);
    return <span className="bs-pics">{Array.from({ length: parts }, (_, i) => <span key={i} className="bs-box" data-cut={(cut && count % cut) || undefined}>{cut && count % cut ? `${t.letter} ÷ ${cut}` : t.letter}</span>)}</span>;
  }
  return (
    <span className="bs-weight" style={{ "--size": Math.min(1, Math.log10(t.weighs * (solving ? count : 1) + 1) / 3) } as React.CSSProperties}>
      {solving ? count * t.weighs : t.weighs}
      {!solving && count > 1 && <em>×{count}</em>}
    </span>
  );
}
