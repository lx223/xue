// Fold a net up, or open a solid out, with a slider. Answer: "folded", "flat" or "part way".
// With `opposite`, tap the square that will end up opposite a letter, then Check folds it to see. Answer: the letter.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { gridNet, type NetFace, netFor } from "../../core/solids/nets";
import { solidWords } from "../../core/solids/solids";
import { NetView } from "../../solids/NetView";
import { MARKED } from "../../solids/pieces";
import { useGlide } from "../../solids/Turn3D";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const ASKED = "#7fd8a4";
const FOLD_MS = 1100;
/** How near the end counts as there. */
const NEAR = 0.04;

export const widget = defineWidget("net-fold", ({ spec, onAnswer, onWork }) => {
  const { opposite } = spec;
  const [picked, setPicked] = useState(opposite && spec.start !== "flat" && spec.start !== "folded" ? spec.start : undefined);
  const [fold, setFold] = useState(spec.start === "folded" || picked ? 1 : 0);
  const now = useRef(fold);
  const shown = useGlide(fold, opposite ? FOLD_MS : 90);
  const net = typeof spec.net === "string" ? netFor(spec.net) : gridNet(spec.net);
  const words = typeof spec.net === "string" ? solidWords(spec.net) : "cube";

  const dress = (face: NetFace) => {
    const { letter } = face;
    if (!opposite || !letter) return {};
    const colour = letter === opposite ? ASKED : letter === picked ? MARKED : undefined;
    const act = () => {
      setPicked(letter);
      setFold(0);
    };
    return { colour, tap: letter === opposite ? undefined : { name: `square ${letter}`, pressed: letter === picked, act } };
  };
  const state = fold > 1 - NEAR ? "folded" : fold < NEAR ? "flat" : "part way";
  const slide = (to: number) => setFold((now.current = to));
  const settle = () => {
    const to = now.current > 1 - NEAR ? 1 : now.current < NEAR ? 0 : now.current;
    slide(to);
    if (to === 0 || to === 1) onWork?.(to ? "folded" : "flat");
  };

  return (
    <div className="widget-choice solid-widget">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="solid-stage">
        <NetView net={net} fold={shown} dress={dress} label={`the net of a ${words}, ${state === "folded" ? "folded up" : state}`} />
      </div>
      <div className="solid-controls">
        {opposite ? (
          <p className="solid-help">Tap a square. Check folds it up.</p>
        ) : (
          <input
            type="range"
            className="fold-slider"
            aria-label="fold the net"
            aria-valuetext={`${Math.round(fold * 100)} per cent folded`}
            min={0}
            max={100}
            step={5}
            value={Math.round(fold * 100)}
            onChange={(e) => slide(Number(e.target.value) / 100)}
            onPointerUp={settle}
            onKeyUp={settle}
          />
        )}
        <Button
          className="btn btn-go w-check"
          disabled={!!opposite && !picked}
          onClick={() => {
            if (!opposite) return onAnswer(state);
            setFold(1);
            onAnswer(picked!);
          }}
        >
          Check ✓
        </Button>
      </div>
    </div>
  );
});
