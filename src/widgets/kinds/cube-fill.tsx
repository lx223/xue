// Fill a box with centimetre cubes, by the cube, the row or the layer. Answer: how many cubes are in the box.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { boxVolume, packed, type Scoop, SCOOPS, scooped, unscooped } from "../../core/solids/cubes";
import type { V3 } from "../../core/solids/geometry";
import { BLUE, cubePieces, LINE } from "../../solids/pieces";
import { Turn3D } from "../../solids/Turn3D";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("cube-fill", ({ spec, onAnswer, onWork }) => {
  const { box } = spec;
  const [w, d, h] = box;
  const [n, setN] = useState(spec.start ?? 0);
  const [last, setLast] = useState<Scoop>("cube");
  const full = n === boxVolume(box);
  const put = (to: number, scoop: Scoop) => {
    setN(to);
    setLast(scoop);
    onWork?.(to);
  };

  return (
    <div className="widget-choice solid-widget">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="solid-stage">
        <span className="turn-badge" aria-live="polite">
          cubes: {n}
        </span>
        <Turn3D pieces={cubePieces(packed(box, n))} radius={Math.hypot(w, d, h) / 2} about={[w / 2, h / 2, d / 2]} from={{ round: 28, up: 30 }} between={[4, 85]} label={`a box ${w} cubes long, ${d} wide and ${h} high, with ${n} ${n === 1 ? "cube" : "cubes"} in it`}>
          {(eye) => <Frame size={[w, h, d]} see={eye.see} empty={!n} />}
        </Turn3D>
      </div>
      <div className="solid-controls">
        {(spec.scoops ?? SCOOPS).map((scoop) => (
          <Button key={scoop} className="btn btn-soft scoop" disabled={full} onClick={() => put(scooped(box, n, scoop), scoop)}>
            <ScoopPicture scoop={scoop} />+ {scoop}
          </Button>
        ))}
        <Button className="btn btn-soft scoop" disabled={!n} onClick={() => put(unscooped(box, n, last), last)}>
          Take out
        </Button>
        <Button className="btn btn-go w-check" disabled={!n} onClick={() => onAnswer(n)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

/** The box itself: glass, so just its edges. */
function Frame({ size, see, empty }: { size: V3; see(p: V3): { x: number; y: number }; empty: boolean }) {
  const corner = (i: number) => see([i & 1 ? size[0] : 0, i & 2 ? size[1] : 0, i & 4 ? size[2] : 0]);
  const lines = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [1, 2, 4].filter((b) => !(i & b)).map((b) => [corner(i), corner(i | b)]));
  return (
    <g style={{ pointerEvents: "none" }} stroke={LINE} strokeWidth={1.2} strokeDasharray="4 3" opacity={0.75}>
      {empty && <polygon points={[0, 1, 5, 4].map(corner).map(({ x, y }) => `${x},${y}`).join(" ")} fill={BLUE} fillOpacity={0.25} stroke="none" />}
      {lines.map(([a, b], i) => (
        <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      ))}
    </g>
  );
}

function ScoopPicture({ scoop }: { scoop: Scoop }) {
  const [across, back] = scoop === "cube" ? [1, 1] : scoop === "row" ? [3, 1] : [3, 3];
  return (
    <svg viewBox="0 0 38 30" aria-hidden="true">
      {Array.from({ length: across * back }, (_, i) => {
        const [x, y] = [(i % across) * 8 + (back - Math.floor(i / across)) * 4 + (across === 1 ? 10 : 1), Math.floor(i / across) * 6 + (back === 1 ? 10 : 4)];
        return <rect key={i} x={x} y={y} width={8} height={back === 1 ? 8 : 6} fill={BLUE} stroke={LINE} />;
      })}
    </svg>
  );
}
