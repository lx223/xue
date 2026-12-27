// Hide and seek: tap a spot to put somebody where Pip says, or say where they are, so that Pip can go and look.
import { Button } from "@ui-sdk/react/button";
import { type ReactNode, useState } from "react";
import { type HideWork, hideNow, type PlaceName, spotsOf } from "../../core/making/hiding";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const INK = { stroke: "#1e293b", strokeWidth: 3, strokeLinejoin: "round" } as const;
/** The middle of each spot, in a picture of 320 by 230, and what is in front of whoever is there. */
interface Scene {
  spots: Record<string, [number, number]>;
  size: number;
  back: ReactNode;
  front?: Record<string, ReactNode>;
}
const panel = <path d="M104 116 H216 V206 H104Z" fill="#d9a066" {...INK} />;
const boxes = [60, 160, 260];
const COLOURS = ["#f87171", "#60a5fa", "#facc15"];
const cell = (i: number) => 104 + (i - 1) * 68;
const SCENES: Record<PlaceName, Scene> = {
  box: {
    size: 62,
    spots: { above: [160, 33], inside: [160, 98], front: [140, 186], behind: [232, 120], left: [48, 180], right: [280, 180] },
    back: (
      <>
        <path d="M0 210 H320" {...INK} />
        <path d="M96 66 H224" stroke="#92400e" strokeWidth={6} strokeLinecap="round" />
        <path d="M120 92 H200 L216 116 H104Z" fill="#7c4a1e" {...INK} />
        {panel}
      </>
    ),
    front: { behind: <path d="M120 92 H200 L216 116 V206 H104 V116Z M104 116 H216" fill="#d9a066" {...INK} />, inside: panel },
  },
  table: {
    size: 62,
    spots: { above: [160, 62], below: [160, 170], left: [38, 176], right: [282, 176] },
    back: (
      <>
        <path d="M0 208 H320" {...INK} />
        <path d="M92 108 V206 M228 108 V206" stroke="#92400e" strokeWidth={11} strokeLinecap="round" />
        <path d="M74 96 H246 V110 H74Z" fill="#d9a066" {...INK} />
      </>
    ),
  },
  row: {
    size: 62,
    spots: { left: [60, 104], middle: [160, 104], right: [260, 104] },
    back: (
      <>
        <path d="M0 200 H320" {...INK} />
        {boxes.map((x) => (
          <path key={x} d={`M${x - 30} 106 H${x + 30} L${x + 42} 124 H${x - 42}Z`} fill="#475569" {...INK} />
        ))}
        {boxes.map((x, i) => (
          <path key={x} d={`M${x - 42} 124 H${x + 42} V198 H${x - 42}Z`} fill={COLOURS[i]} {...INK} />
        ))}
      </>
    ),
    front: Object.fromEntries(["left", "middle", "right"].map((k, i) => [k, <path key={k} d={`M${boxes[i] - 42} 124 H${boxes[i] + 42} V198 H${boxes[i] - 42}Z`} fill={COLOURS[i]} {...INK} />])),
  },
  shelves: {
    size: 54,
    spots: { top: [160, 42], middle: [160, 110], bottom: [160, 178] },
    back: (
      <>
        <path d="M76 8 H244 V216 H76Z" fill="#fef3c7" stroke="#92400e" strokeWidth={8} strokeLinejoin="round" />
        <path d="M76 76 H244 M76 144 H244" stroke="#92400e" strokeWidth={8} />
        {[0, 1, 2].map((i) => (
          <g key={i} fill={COLOURS[i]} stroke="#1e293b" strokeWidth={2}>
            <path d={`M88 ${30 + i * 68} h11 v42 h-11Z M99 ${36 + i * 68} h9 v36 h-9Z`} />
          </g>
        ))}
      </>
    ),
  },
  grid: {
    size: 52,
    spots: Object.fromEntries([0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => [`${r}${c}`, [cell(c) + 56, 45 + r * 68]]))),
    back: (
      <>
        <path d="M58 11 H262 V215 H58Z" fill="#fff" {...INK} />
        <path d="M126 11 V215 M194 11 V215 M58 79 H262 M58 147 H262" stroke="#1e293b" strokeWidth={3} />
      </>
    ),
  },
};

export const widget = defineWidget("hide-and-seek", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<HideWork>(spec.start);
  const { place, who, by, clues, words = [] } = spec;
  const { spots, size, back, front } = SCENES[place];
  const now = hideNow(spec, work);
  const all = now.turn >= clues.length;
  const act = (did: string) => {
    const next = { did: [...work.did, did] };
    setWork(next);
    onWork?.(next);
    const after = hideNow(spec, next);
    if (after.turn < clues.length) void speak(after.ok && by === "put" ? `${after.note} Now ${clues[after.turn]}.` : after.note);
  };
  const clue = clues[Math.min(now.turn, clues.length - 1)];
  // where they are now: where they were last put, or where they are hiding
  const here = by === "put" ? now.last : clue;
  const pic = here && <image key={`${here}${work.did.length}`} className="hs-who" href={iconUrl(who.icon)} x={spots[here][0] - size / 2} y={spots[here][1] - size / 2} width={size} height={size} />;
  const hidden = here === "behind";
  return (
    <div className="widget-choice hs" data-place={place}>
      {spec.show && <VisualView visual={spec.show} />}
      {by === "put" && (
        <p className="hs-clue" data-done={all || undefined}>
          {all ? "All done!" : `Put ${who.name} ${clue}.`}
        </p>
      )}
      <div className="hs-stage">
        <svg viewBox="0 0 320 230" role="img" aria-label={by === "tell" || !here ? `${who.name} and the ${place}` : `${who.name} is ${spotsOf(place)[here].words[0]}`}>
          {hidden && pic}
          {back}
          {!hidden && pic}
          {here && front?.[here]}
        </svg>
        {by === "put" &&
          Object.entries(spots).map(([id, [x, y]]) => (
            <button key={id} type="button" className="hs-spot" data-spot={id} aria-label={spotsOf(place)[id].words[0]} disabled={all} style={{ left: `${(x / 320) * 100}%`, top: `${(y / 230) * 100}%` }} onClick={() => act(id)} />
          ))}
      </div>
      <p className="hs-note" aria-live="polite" data-ok={now.ok || undefined}>
        {now.note || (by === "put" ? "Tap a circle." : `Tell Pip where ${who.name} is.`)}
      </p>
      {by === "tell" && (
        <div className="hs-words" role="group" aria-label="where?">
          {words.map((w) => (
            <Button key={w} className="btn btn-soft" disabled={all} onClick={() => act(w)}>
              {w}
            </Button>
          ))}
        </div>
      )}
      {clues.length > 1 && (
        <p className="hs-turns" aria-label={`${now.turn} of ${clues.length} done`}>
          {clues.map((_, i) => (
            <i key={i} data-done={i < now.turn || undefined} />
          ))}
        </p>
      )}
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
