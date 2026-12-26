// Turn a solid round and tap each of its faces, edges or vertices to mark it. Answer: how many were marked.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { type Solid, solidFor, solidWords } from "../../core/solids/solids";
import { LINE, MARKED, solidPieces } from "../../solids/pieces";
import { type Eye, tapProps, Turn3D } from "../../solids/Turn3D";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const ONE = { faces: "face", edges: "edge", vertices: "vertex" } as const;

export const widget = defineWidget("solid-count", ({ spec, onAnswer }) => {
  const { part } = spec;
  const [marked, setMarked] = useState<number[]>([]);
  const solid = solidFor(spec.solid);
  const tap = (i: number) => setMarked((m) => (m.includes(i) ? m.filter((x) => x !== i) : [...m, i]));
  const name = (i: number) => `${ONE[part]}${marked.includes(i) ? ", marked" : ""}`;

  const pieces = solidPieces(solid).map((p, i) => {
    const { face } = solid.pieces[i];
    if (part !== "faces") return p;
    return { ...p, colour: marked.includes(face) ? MARKED : p.colour, tap: { name: name(face), pressed: marked.includes(face), act: () => tap(face) } };
  });

  return (
    <div className="widget-choice solid-widget">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="solid-stage">
        <span className="turn-badge" aria-live="polite">
          {part}: {marked.length}
        </span>
        <Turn3D pieces={pieces} radius={solid.radius * 1.06} from={{ round: 28, up: 22 }} label={`${solidWords(spec.solid)}. Turn it, and tap the ${part}.`}>
          {(eye) => part !== "faces" && <Lines solid={solid} eye={eye} part={part} marked={marked} name={name} tap={tap} />}
        </Turn3D>
      </div>
      <div className="solid-controls">
        <p className="solid-help">Drag to turn it. Tap each {ONE[part]} you find.</p>
        <Button className="btn btn-go w-check" disabled={!marked.length} onClick={() => onAnswer(marked.length)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});

interface LinesProps {
  solid: Solid;
  eye: Eye;
  part: "edges" | "vertices";
  marked: number[];
  name(i: number): string;
  tap(i: number): void;
}

/** The edges or vertices on the side you can see. */
function Lines({ solid, eye, part, marked, name, tap }: LinesProps) {
  const seen = solid.pieces.map((p) => eye.sees(p.corners));
  if (part === "vertices")
    return solid.vertices.map((v, i) => {
      if (!v.sides.some((s) => seen[s])) return null;
      const { x, y } = eye.see(v.at);
      return (
        <g key={i} {...tapProps(name(i), () => tap(i), marked.includes(i))}>
          <circle cx={x} cy={y} r={15} fill="transparent" />
          <circle cx={x} cy={y} r={marked.includes(i) ? 8 : 4.5} fill={marked.includes(i) ? MARKED : "#fff"} stroke={LINE} strokeWidth={2} />
        </g>
      );
    });
  return solid.edges.map((edge, i) => {
    const near = edge.filter((l) => l.sides.some((s) => seen[s]));
    if (!near.length) return null;
    const d = near.map((l) => [eye.see(l.from), eye.see(l.to)].map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`)).map(([a, b]) => `M${a}L${b}`).join("");
    const on = marked.includes(i);
    return (
      <g key={i} {...tapProps(name(i), () => tap(i), on)}>
        <path d={d} stroke="transparent" strokeWidth={17} fill="none" strokeLinecap="round" />
        <path d={d} stroke={on ? MARKED : LINE} strokeWidth={on ? 7 : 3} fill="none" strokeLinecap="round" />
      </g>
    );
  });
}
