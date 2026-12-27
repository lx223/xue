// Small models of the sky and of space: move the dial (or drag the picture), turn the switches, and see what changes, from more than one side.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { endOf, labOf, more, spaceNow, type SpaceWork } from "../../core/space/lab";
import { picturesOf } from "../../space3d/pictures";
import { SpaceView } from "../../space3d/SpaceView";
import { VisualView } from "../../visuals/views";
import { useSayTile } from "../CardFace";
import { defineWidget } from "../types";

/** What the picture in the window is of. */
const CAPTION: Record<string, string> = { space: "From space", sky: "What Pip sees", garden: "In the garden", side: "From the side", telescope: "In the telescope" };

export const widget = defineWidget("space-lab", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<SpaceWork>(spec.start);
  const [swapped, setSwapped] = useState(false);
  const latest = useRef(work);
  const say = useSayTile();
  const now = spaceNow(spec, work);
  const { dial, switches } = labOf(spec);
  const end = endOf(spec);
  const figure = spec.figure ?? "orion";
  const reading = dial.says({ at: now.at, set: now.set, figure, spec });

  const act = (what: string) => {
    latest.current = more(spec, latest.current, what);
    setWork(latest.current);
  };
  const dialTo = (at: number) => {
    const to = Math.min(end, Math.max(0, Math.round(at)));
    if (to !== spaceNow(spec, latest.current).at) act(`to:${to}`);
  };
  /** The child has let go: only now does Pip look at it, because the dial passes other places on the way. */
  const settle = () => {
    onWork?.(latest.current);
    say(spaceNow(spec, latest.current).note);
  };
  const press = (what: string) => {
    act(what);
    settle();
  };

  const both = picturesOf(spec);
  const [big, other] = swapped && both[1] ? [both[1], both[0]] : both;
  const withDial = spec.use.includes("to") && spec.lab !== "stars";
  return (
    <div className="widget-choice space-lab" data-lab={spec.lab}>
      {spec.show && <VisualView visual={spec.show} />}
      <SpaceView
        spec={spec} now={now} big={big} other={other} onSwap={() => setSwapped(!swapped)} onDrag={dialTo} onSettle={settle}
        onTap={(what) => (!what.startsWith("to:") || what === `to:${now.at + 1}` ? press(what) : say(`Tap star number ${now.at + 1}.`))}
        label={now.note} caption={CAPTION[other] ?? ""}
      />
      <p className="space-note" aria-live="polite">
        {now.note}
      </p>
      <div className="space-tools">
        {spec.use.filter((k) => switches[k]).map((k) => (
          <div key={k} className="space-switch" data-many={switches[k].options.length > 3 || undefined} role="group" aria-label={switches[k].label}>
            <span>{switches[k].label}</span>
            {switches[k].options.map(([id, label]) => (
              <button key={id} type="button" data-do={`${k}:${id}`} aria-pressed={now.set[k] === id} onClick={() => now.set[k] !== id && press(`${k}:${id}`)}>
                {label}
              </button>
            ))}
          </div>
        ))}
        {withDial && (
          <div className="space-dial">
            <output data-secret={spec.secret || undefined}>{spec.secret ? "What time is it?" : reading}</output>
            <button type="button" data-step="back" disabled={now.at <= 0} onClick={() => press(`to:${now.at - 1}`)}>
              ◀ {dial.back}
            </button>
            <input
              type="range" className="moon-slider" aria-label={`move ${dial.label}`} aria-valuetext={spec.secret ? "hidden" : reading} min={0} max={end} step={1} value={now.at}
              onChange={(e) => dialTo(Number(e.target.value))} onPointerUp={settle} onKeyUp={settle}
            />
            <button type="button" data-step="on" disabled={now.at >= end} onClick={() => press(`to:${now.at + 1}`)}>
              {dial.on} ▶
            </button>
          </div>
        )}
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(latest.current)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
