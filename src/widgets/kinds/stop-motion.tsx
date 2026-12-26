// A little film studio: a toy to push along a table, a camera, and the strip of photos that makes the film.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useRef, useState } from "react";
import type { IconName } from "../../core/content/icon-names";
import { BIG, type FilmWork, type Frame, MOST_FRAMES, moveToy, shoot, takeOut, TINY } from "../../core/making/film";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const A_PHOTO = 220; // ms each photo is on show

export const widget = defineWidget("stop-motion", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<FilmWork>(spec.start);
  const [picked, setPicked] = useState<number>(); // the photo being looked at
  const [showing, setShowing] = useState<number>(); // the photo on show while the film plays
  const { frames, at } = work;
  const table = useRef<HTMLDivElement>(null);
  const change = (next: FilmWork) => {
    setWork(next);
    setPicked(undefined);
    onWork?.(next);
  };

  useEffect(() => {
    if (showing === undefined) return;
    const timer = setTimeout(
      () => {
        if (showing + 1 < frames.length) return setShowing(showing + 1);
        setShowing(undefined);
        const next = { ...work, played: true };
        setWork(next);
        onWork?.(next);
      },
      showing + 1 < frames.length ? A_PHOTO : 700,
    );
    return () => clearTimeout(timer);
  }, [showing, frames, work, onWork]);

  const playing = showing !== undefined;
  const drag = (e: React.PointerEvent) => {
    if (playing || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = table.current!.getBoundingClientRect();
    change({ frames, at: Math.max(0, Math.min(100, Math.round((((e.clientX - box.left) / box.width - 0.12) / 0.76) * 100))) });
  };
  const seen: Frame = playing ? frames[showing] : picked !== undefined ? frames[picked] : { at };

  return (
    <div className="widget-choice sm">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="sm-table" ref={table} data-playing={playing || undefined}>
        <Scenery />
        {!playing && picked === undefined && frames.length > 0 && <Toy toy={spec.toy} at={frames.at(-1)!.at} ghost />}
        {!playing && picked === undefined ? (
          <button type="button" className="sm-drag" aria-label={`the ${spec.toy.replaceAll("-", " ")}, ${at} along`} style={{ left: `${12 + at * 0.76}%` }} onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag} onKeyDown={(e) => (e.key === "ArrowRight" ? change(moveToy(work, 1)) : e.key === "ArrowLeft" && change(moveToy(work, -1)))}>
            <img src={iconUrl(spec.toy)} alt="" draggable={false} />
          </button>
        ) : (
          <Toy toy={spec.toy} at={seen.at} />
        )}
        {seen.hand && <Hand />}
        <span className="sm-label">{playing ? "▶ Your film" : picked !== undefined ? `Photo ${picked + 1}` : "On the table"}</span>
      </div>
      <div className="sm-strip" role="group" aria-label="the photos">
        {frames.map((f, i) => (
          <button key={i} type="button" aria-label={`photo ${i + 1}${f.hand ? ", with a hand in it" : ""}`} aria-pressed={(playing ? showing : picked) === i} disabled={playing} onClick={() => setPicked(picked === i ? undefined : i)}>
            <Toy toy={spec.toy} at={f.at} />
            {f.hand && <Hand />}
            <small>{i + 1}</small>
          </button>
        ))}
        {!frames.length && <p>No photos yet</p>}
      </div>
      <div className="sm-tools">
        {picked !== undefined ? (
          <>
            <button type="button" onClick={() => change(takeOut(work, picked))}>
              Take out photo {picked + 1}
            </button>
            <button type="button" onClick={() => setPicked(undefined)}>
              Back to the table
            </button>
          </>
        ) : (
          <>
            <button type="button" disabled={playing || at === 100} onClick={() => change(moveToy(work, TINY))}>
              Tiny move
            </button>
            <button type="button" disabled={playing || at === 100} onClick={() => change(moveToy(work, BIG))}>
              Big jump
            </button>
            <button type="button" className="sm-shoot" disabled={playing || frames.length === MOST_FRAMES} onClick={() => change(shoot(work))}>
              📷 Take a photo
            </button>
          </>
        )}
      </div>
      <div className="w-check">
        <Button className="btn btn-soft" disabled={playing || frames.length < 2} onClick={() => (setPicked(undefined), setShowing(0))}>
          ▶ Play
        </Button>
        <Button className="btn btn-go" disabled={playing} onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

const Toy = ({ toy, at, ghost }: { toy: IconName; at: number; ghost?: boolean }) => <img className="sm-toy" data-ghost={ghost || undefined} src={iconUrl(toy)} alt="" style={{ left: `${12 + at * 0.76}%` }} />;
const Hand = () => <img className="sm-hand" src={iconUrl("raised-hand")} alt="" />;
const Scenery = () => (
  <svg className="sm-scenery" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden>
    <rect width="200" height="80" fill="#bfdbfe" />
    <path d="M0 50 Q30 22 62 48 T130 44 T200 46 V80 H0Z" fill="#93c5fd" />
    <rect y="58" width="200" height="22" fill="#d6a26a" />
    <rect y="58" width="200" height="2" fill="#a8743f" />
  </svg>
);
