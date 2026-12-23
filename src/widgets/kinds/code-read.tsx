// Read a program and answer: tap the square where the robot stops, tap a block (find the bug), or choose / type.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { CodeList, WorldSVG, worldWidth } from "../../visuals/code";
import { VisualView } from "../../visuals/views";
import { RespondArea } from "../parts";
import { defineWidget } from "../types";

export const widget = defineWidget("code-read", ({ spec, onAnswer }) => {
  const [cell, setCell] = useState<{ x: number; y: number }>();
  const [path, setPath] = useState<string>();
  const { code, world, tap, inputs } = spec;
  return (
    <div className="widget-choice">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="w-code">
        <CodeList code={code} inputs={inputs} picked={path} onTap={tap === "block" ? (r) => setPath(r.path) : undefined} />
        {world && (
          <div className="v-world" style={{ width: worldWidth(world) }}>
            <WorldSVG world={world} picked={cell} onTap={tap === "cell" ? setCell : undefined} />
          </div>
        )}
      </div>
      {tap ? (
        <>
          <p className="widget-help">{tap === "cell" ? "Tap a square." : "Tap a block."}</p>
          <Button className="btn btn-go" disabled={tap === "cell" ? !cell : path === undefined} onClick={() => onAnswer(tap === "cell" ? cell! : path!)}>
            Check ✓
          </Button>
        </>
      ) : (
        <RespondArea spec={spec} onAnswer={onAnswer} />
      )}
    </div>
  );
});
