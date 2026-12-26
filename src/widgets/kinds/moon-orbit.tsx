// Move the Moon round the Earth until Pip sees the phase asked for. Drag the Moon, or use the slider. Answer: the phase.
import { Button } from "@ui-sdk/react/button";
import { useRef, useState } from "react";
import { MoonView } from "../../space3d/MoonView";
import { angleOf, phaseAt } from "../../core/space/phases";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

/** Degrees moved by one press of an arrow key. */
const STEP = 5;

export const widget = defineWidget("moon-orbit", ({ spec, onAnswer, onWork }) => {
  const [angle, setAngle] = useState(() => angleOf(spec.start ?? "waxing crescent"));
  const [place, setPlace] = useState<"space" | "earth">("space");
  const [touched, setTouched] = useState(false);
  const [peek, setPeek] = useState(false); // the steam clears when the child checks
  const now = useRef(angle);
  const phase = phaseAt(angle);
  const covered = !!spec.covered && !peek;

  const turn = (to: number) => {
    now.current = to;
    setAngle(to);
    setTouched(true);
    setPeek(false);
  };
  // Only once the Moon is let go: it passes other phases on the way. With the window covered, seeing Pip react would give it away.
  const settle = () => {
    if (!spec.covered) onWork?.(phaseAt(now.current));
  };

  return (
    <div className="widget-choice moon-orbit">
      {spec.show && <VisualView visual={spec.show} />}
      <MoonView
        angle={angle}
        onAngle={turn}
        onSettle={settle}
        place={place}
        onPlace={(p) => !covered && setPlace(p)}
        shadow={!!spec.shadow}
        covered={covered}
        hint={!touched}
        phase={phase}
        caption={place === "earth" ? "From space" : spec.names && !covered ? phase : "What Pip sees"}
      />
      <div className="moon-controls">
        <input
          type="range"
          className="moon-slider"
          aria-label="move the Moon round the Earth"
          aria-valuetext={covered ? `${Math.round(angle / 3.6)} per cent of the way round` : phase}
          min={0}
          max={360 - STEP}
          step={STEP}
          value={angle}
          onChange={(e) => turn(Number(e.target.value))}
          onPointerUp={settle}
          onKeyUp={settle}
        />
        <Button
          className="btn btn-go w-check"
          onClick={() => {
            setPeek(true);
            onAnswer(phase);
          }}
        >
          Check ✓
        </Button>
      </div>
      <p className="moon-note">Not to scale. The real Moon is much further away.</p>
    </div>
  );
});
