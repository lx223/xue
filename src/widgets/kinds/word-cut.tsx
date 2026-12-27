// Scissors for a word. Touch anywhere on it and slide: the scissors stay at the nearest gap between two letters, and cut when
// the finger lifts, so letters can be closer together than a finger is wide. Tapping a cut glues it again.
import { Button } from "@ui-sdk/react/button";
import { type PointerEvent, useRef, useState } from "react";
import { cutsOf, type CutWork, snip } from "../../core/making/words";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("word-cut", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<CutWork>(spec.start);
  const [aim, setAim] = useState<number>(); // the gap the scissors are at
  const strip = useRef<HTMLDivElement>(null);
  const cuts = cutsOf(work);
  const from = [0, ...cuts];
  const n = work.pieces.length;

  const cut = (at: number) => {
    const next = snip(spec, work, at);
    setWork(next);
    onWork?.(next);
  };
  const nearest = (e: PointerEvent) => {
    const gaps = [...strip.current!.querySelectorAll<HTMLElement>("[data-gap]")];
    const far = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return Math.abs(r.left + r.width / 2 - e.clientX);
    };
    return Number(gaps.reduce((a, b) => (far(b) < far(a) ? b : a)).dataset.gap);
  };

  return (
    <div className="widget-choice wc">
      {spec.show && <VisualView visual={spec.show} />}
      {spec.picture && <img className="wc-picture" src={iconUrl(spec.picture)} alt="" />}
      <div
        className="wc-word"
        ref={strip}
        role="group"
        aria-label={spec.word}
        style={{ "--letters": spec.word.length, "--pieces": n } as React.CSSProperties}
        onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), setAim(nearest(e)))}
        onPointerMove={(e) => aim !== undefined && setAim(nearest(e))}
        onPointerUp={() => (aim !== undefined && cut(aim), setAim(undefined))}
        onPointerCancel={() => setAim(undefined)}
      >
        {work.pieces.map((piece, i) => (
          <span key={from[i]} className="wc-piece" data-paint={n > 1 ? i % 4 : undefined}>
            <span className="wc-letters">
              {[...piece].map((c, k) => {
                const at = from[i] + k + 1;
                return (
                  <span key={k}>
                    {c}
                    {at < spec.word.length && (
                      <button
                        type="button"
                        data-gap={at}
                        data-aim={aim === at || undefined}
                        aria-pressed={cuts.includes(at)}
                        aria-label={`cut after ${spec.word.slice(0, at)}`}
                        onClick={(e) => e.detail === 0 && cut(at)} // from a keyboard; a finger is followed above
                      >
                        <i />
                      </button>
                    )}
                  </span>
                );
              })}
            </span>
            {n > 1 && spec.by === "sounds" && <i className="wc-dot" data-team={piece.length > 1 || undefined} />}
            {n > 1 && spec.by === "beats" && <i className="wc-clap">👏</i>}
            {spec.pieces?.[piece] && n > 1 && <small>{spec.pieces[piece]}</small>}
          </span>
        ))}
      </div>
      <p className="wc-count" aria-live="polite">{n > 1 && `${n} ${spec.by}. `}<span>{n === 1 ? "Tap between two letters to cut." : spec.start.pieces.length > 1 && "Tap a gap to glue it."}</span></p>
      <div className="w-check">
        <Button className="btn btn-soft" onClick={() => void speak(spec.word)}>
          🔊 Hear it
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
