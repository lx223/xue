// A sentence train: couple trucks on, move them about and take them off, by finger or by tapping, until the sentence says
// what it should. Where the order changes what happens, the pictures change too.
import { Button } from "@ui-sdk/react/button";
import { Fragment, type MouseEvent, type PointerEvent, useRef, useState } from "react";
import { couple, shunt, trainIs, trainText, type TrainWork, uncouple, written } from "../../core/making/train";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("sentence-train", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<TrainWork>(spec.start);
  const [picked, setPicked] = useState<string>();
  const [drag, setDrag] = useState<{ id: string; x: number; y: number }>();
  const from = useRef<{ x: number; y: number }>(undefined); // where the finger went down
  const dragged = useRef(false);
  const track = useRef<HTMLDivElement>(null);
  const on = work.trucks;
  const words = written(spec, work);
  const truck = new Map(spec.trucks.map((t) => [t.id, t]));
  const jobs = [...new Set(spec.trucks.map((t) => t.job))];
  const yard = spec.trucks.filter((t) => !on.includes(t.id));
  const meaning = on.length ? spec.means?.find((m) => trainIs(work, m.when, spec)) : undefined;
  const pictures = meaning?.pictures ?? on.flatMap((id) => truck.get(id)!.pictures ?? []);
  const at = picked ? on.indexOf(picked) : -1;

  const change = (next: TrainWork) => {
    if (next.trucks.join() === on.join()) return;
    setWork(next);
    onWork?.(next);
  };
  const tap = (id: string) => {
    if (dragged.current) return; // the end of a drag is a click too
    if (on.includes(id)) return setPicked(picked === id ? undefined : id);
    const same = at >= 0 && truck.get(id)!.job && truck.get(id)!.job === truck.get(picked!)!.job; // swap one for the other
    change(same ? couple(spec, uncouple(work, picked!), id, at) : couple(spec, work, id, at < 0 ? undefined : at + 1));
    setPicked(undefined);
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => (e.currentTarget.setPointerCapture(e.pointerId), (dragged.current = false), (from.current = { x: e.clientX, y: e.clientY }));
  const pull = (e: PointerEvent, id: string) => {
    if (!from.current || (!dragged.current && Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) < 8)) return;
    dragged.current = true;
    setDrag({ id, x: e.clientX, y: e.clientY });
  };
  const drop = (e: PointerEvent, id: string) => {
    from.current = undefined;
    if (!dragged.current) return;
    setDrag(undefined);
    setPicked(undefined);
    const box = track.current!.getBoundingClientRect();
    if (e.clientY < box.top - 30 || e.clientY > box.bottom + 20) return change(uncouple(work, id));
    // It goes behind every truck that is on a row above, or further left on the same row.
    const before = [...track.current!.querySelectorAll<HTMLElement>("[data-truck]")].filter((el) => {
      const r = el.getBoundingClientRect();
      return el.dataset.truck !== id && (r.bottom < e.clientY || (r.top < e.clientY && r.left + r.width / 2 < e.clientX));
    }).length;
    change(on.includes(id) ? shunt(work, id, before) : couple(spec, work, id, before));
  };
  const hold = (id: string) => ({
    onPointerDown: down,
    onPointerMove: (e: PointerEvent) => pull(e, id),
    onPointerUp: (e: PointerEvent) => drop(e, id),
    onPointerCancel: () => (setDrag(undefined), (from.current = undefined)),
    onClick: (e: MouseEvent) => (e.detail || (dragged.current = false), tap(id)),
  });
  const look = (id: string, text: string) => {
    const { job } = truck.get(id)!;
    return (
      <>
        {spec.signs && job && <small>{spec.signs[job] ?? job}</small>}
        <b>{text}</b>
      </>
    );
  };
  const paint = (id: string) => ({ "data-paint": truck.get(id)!.job ? jobs.indexOf(truck.get(id)!.job) % 6 : undefined });

  return (
    <div className="widget-choice tr">
      {spec.show && <VisualView visual={spec.show} />}
      {(spec.means || spec.trucks.some((t) => t.pictures)) && (
        <div className="pu-means tr-means" aria-live="polite">
          {pictures.length > 0 && <span>{pictures.slice(0, 5).map((p, i) => <img key={i} src={iconUrl(p)} alt="" />)}</span>}
          {meaning && <p>{meaning.says}</p>}
        </div>
      )}
      <div className="tr-track" ref={track} role="group" aria-label="the train">
        <img className="tr-engine" src={iconUrl("locomotive")} alt="" />
        {on.map((id, i) => (
          <Fragment key={id}>
            {" "}
            {truck.get(id)!.stuck
              ? <span className="tr-truck" data-truck={id} data-stuck {...paint(id)}>{look(id, words[i])}</span>
              : <Button className="tr-truck" data-truck={id} aria-pressed={picked === id} data-held={drag?.id === id || undefined} {...paint(id)} {...hold(id)}>{look(id, words[i])}</Button>}
          </Fragment>
        ))}
      </div>
      <div className="tr-tools" role="group" aria-label="move the truck">
        {at >= 0 ? (
          <>
            <Button className="btn btn-soft" aria-label="move it left" disabled={!at} onClick={() => change(shunt(work, picked!, at - 1))}>◀</Button>
            <Button className="btn btn-soft" onClick={() => (change(uncouple(work, picked!)), setPicked(undefined))}>Take off</Button>
            <Button className="btn btn-soft" aria-label="move it right" disabled={at === on.length - 1} onClick={() => change(shunt(work, picked!, at + 1))}>▶</Button>
          </>
        ) : <p>{on.length ? "Drag the trucks, or tap one." : "Tap a truck to couple it on."}</p>}
      </div>
      <div className="tr-yard" role="group" aria-label="the yard" data-empty={!yard.length || undefined}>
        {yard.map((t) => <Button key={t.id} className="tr-truck" data-truck={t.id} data-held={drag?.id === t.id || undefined} {...paint(t.id)} {...hold(t.id)}>{look(t.id, t.text)}</Button>)}
      </div>
      {drag && <span className="tr-truck tr-drag" style={{ left: drag.x, top: drag.y }} {...paint(drag.id)}>{look(drag.id, truck.get(drag.id)!.text)}</span>}
      <div className="w-check">
        <Button className="btn btn-soft" disabled={!on.length} onClick={() => void speak(trainText(spec, work))}>
          🔊 Read it
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
