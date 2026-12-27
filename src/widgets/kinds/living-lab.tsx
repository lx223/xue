// Inside a living thing: tap a place to go there, or do something where you are, and see what changes. A step that can't work says why.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { actsOf, sceneOf, stepsNow, type StepWork } from "../../core/making/living";
import { VisualView } from "../../visuals/views";
import { useSayTile } from "../CardFace";
import { SCENE_VIEWS } from "../living-scenes";
import { defineWidget } from "../types";

const MOST = 60;

export const widget = defineWidget("living-lab", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<StepWork>(spec.start);
  const say = useSayTile();
  const { did } = work;
  const { acts } = sceneOf(spec);
  const now = stepsNow(spec, work);
  const { places, high, Back, token, chips } = SCENE_VIEWS[spec.scene];
  const change = (next: string[]) => {
    setWork({ did: next });
    onWork?.({ did: next });
  };
  const act = (d: string) => {
    if (did.length >= MOST) return;
    const next = [...did, d];
    change(next);
    say(stepsNow(spec, { did: next }).note);
  };
  const can = actsOf(spec);
  const at = Object.keys(places).find((x) => now.so.has(`at:${x}`));
  const spot = (x: number, y: number) => ({ left: `${(x / 360) * 100}%`, top: `${(y / high) * 100}%` });
  return (
    <div className="widget-choice lv" data-scene={spec.scene}>
      {spec.show && <VisualView visual={spec.show} />}
      <div className="lv-scene" style={{ aspectRatio: `360 / ${high}` }}>
        <svg viewBox={`0 0 360 ${high}`} aria-hidden>
          <Back so={now.so} was={now.was} />
        </svg>
        {Object.entries(places).map(([id, [x, y]]) =>
          can.includes(id) ? (
            <button key={id} type="button" className="lv-place" data-do={id} data-here={id === at || undefined} aria-current={id === at || undefined} style={spot(x, y)} onClick={() => act(id)}>
              {acts[id].label}
            </button>
          ) : null,
        )}
        {at && token && (
          <span className="lv-token" style={spot(places[at][0] + (places[at][2] ?? 0), places[at][1] + (places[at][3] ?? 24))} aria-hidden>
            {token(now.so)}
          </span>
        )}
      </div>
      <p className="lv-note" aria-live="polite" data-stuck={now.stuck || undefined}>
        {now.note}
      </p>
      <ul className="lv-chips" aria-label="now">
        {chips.map(([flag, text, tone]) => now.so.has(flag) && <li key={flag} data-tone={tone}>{text}</li>)}
      </ul>
      <div className="lv-tools" role="group" aria-label="things to do">
        {can
          .filter((id) => !places[id])
          .map((id) => (
            <button key={id} type="button" data-do={id} onClick={() => act(id)}>
              {acts[id].label}
            </button>
          ))}
      </div>
      <div className="w-check">
        <Button className="btn btn-soft" disabled={did.length <= spec.start.did.length} onClick={() => change(did.slice(0, -1))}>
          Undo
        </Button>
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
