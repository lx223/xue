// Two pictures: what was really there, and the photo that people will see. Crop it, paint things out or paste things in, and hear what
// somebody thinks who sees only the photo.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { cutStrip, MOST_OFF, paintOut, pasteIn, relight, STRIP, stripsOf, type Thing, thingsIn, thinksNow, type TrickTool, type TrickWork } from "../../core/making/tricks";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { Backdrop } from "../places";
import { defineWidget } from "../types";

const LIGHT = { [-1]: 0.35, 0: 1, 1: 1.7 } as Record<number, number>;

export const widget = defineWidget("photo-tricks", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<TrickWork>(spec.start);
  const change = (next: TrickWork) => {
    setWork(next);
    onWork?.(next);
  };
  const can = (t: TrickTool) => spec.tools.includes(t);
  const [left, right] = stripsOf(work).map((n) => n * STRIP);
  const wide = 200 - left - right;
  const { light = 0 } = work;
  const inIt = thingsIn(spec, work);
  const filter = `brightness(${LIGHT[light]})`;
  const names = (things: Thing[]) => things.map((t) => t.name).join(", ") || "nothing";
  const tool = (label: string, on: () => void, extra?: { "aria-pressed"?: boolean; disabled?: boolean }) => (
    <button key={label} type="button" onClick={on} {...extra}>
      {label}
    </button>
  );

  return (
    <div className="widget-choice pt">
      {spec.show && <VisualView visual={spec.show} />}
      <figure className="pt-real">
        <figcaption>What was there</figcaption>
        <div>
          <svg viewBox="0 0 200 100" role="img" aria-label={`what was there: ${names(spec.things)}`}>
            <Backdrop place={spec.place} />
            <Things things={spec.things} />
            {can("crop") && (
              <>
                <rect width={left} height="100" fill="rgb(15 23 42 / 0.6)" />
                <rect x={200 - right} width={right} height="100" fill="rgb(15 23 42 / 0.6)" />
                <rect x={left + 1} y="1" width={wide - 2} height="98" fill="none" stroke="#facc15" strokeWidth="2.5" />
              </>
            )}
          </svg>
          {can("crop") &&
            (["left", "right"] as const).map((side, i) => (
              <button key={side} type="button" className="ph-cut" data-side={side} aria-label={`cut a strip off the ${side}`} disabled={(left + right) / STRIP >= MOST_OFF} onClick={() => change(cutStrip(work, i as 0 | 1))}>
                ✂
              </button>
            ))}
        </div>
      </figure>
      <figure className="pt-shared">
        <figcaption>What people see</figcaption>
        <div className="pt-photo" style={{ aspectRatio: `${wide} / 100` }}>
          <svg viewBox={`${left} 0 ${wide} 100`} style={{ filter }} role="img" aria-label={`the photo: ${names(inIt.filter((t) => t.at[0] > left && t.at[0] < 200 - right))}${light < 0 ? ", too dark" : light > 0 ? ", too bright" : ""}`}>
            <Backdrop place={spec.place} />
            <Things things={inIt} />
          </svg>
          {can("paint") &&
            inIt
              .filter((t) => t.at[0] > left && t.at[0] < 200 - right)
              .map((t) => <button key={t.id} type="button" className="pt-thing" data-paint={t.id} aria-label={`paint out ${t.name}`} style={{ left: `${((t.at[0] - left) / wide) * 100}%`, top: `${t.at[1]}%`, width: `${(t.size / wide) * 100}%`, height: `${t.size}%` }} onClick={() => change(paintOut(work, t.id))} />)}
          {work.label && <b className="pt-label">Edited</b>}
        </div>
        <p className="pt-thinks" aria-live="polite">
          {thinksNow(spec, work)}
        </p>
      </figure>
      <div className="ph-tools" role="group" aria-label="photo tools">
        {spec.extras?.map((t) => (
          <button key={t.id} type="button" data-paste={t.id} aria-pressed={!!work.added?.includes(t.id)} onClick={() => change(pasteIn(work, t.id))}>
            <img src={iconUrl(t.icon)} alt="" /> Add {t.name}
          </button>
        ))}
        {can("light") && tool("Brighter", () => change(relight(work, 1)), { disabled: light === 1 })}
        {can("light") && tool("Darker", () => change(relight(work, -1)), { disabled: light === -1 })}
        {can("label") && tool("Say it's edited", () => change({ ...work, label: !work.label }), { "aria-pressed": !!work.label })}
        {can("paint") && <p>Tap something in the photo to paint it out.</p>}
        {work !== spec.start && tool("Start again", () => change(spec.start))}
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

const Things = ({ things }: { things: Thing[] }) => things.map((t) => <image key={t.id} href={iconUrl(t.icon)} x={t.at[0] - t.size / 2} y={t.at[1] - t.size / 2} width={t.size} height={t.size} />);
