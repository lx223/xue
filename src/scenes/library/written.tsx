// Written: a written method worked step by step (round 8) — column addition and subtraction with exchanges, short
// and long multiplication, short (bus stop) and long division. Each column (or division step) appears in turn with
// its exchange marks; the caption gives the whole calculation once it is done.
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { writtenLayout, writtenProblems, type WrittenMethod } from "../../core/items/written";
import { s } from "../../core/schema";
import { WrittenSVG } from "../../visuals/written";
import { defineScene, SCENE_H, SCENE_W, Stage, type SceneInput } from "../common";

type WrittenP = { method: WrittenMethod; a: number; b: number; caption?: "sum" | "none" };

const SIGN: Record<WrittenMethod, string> = { add: "+", sub: "−", "short-mul": "×", "long-mul": "×", "short-div": "÷", "long-div": "÷" };

/** Frames per step so the whole method fits the beat, with a short pause at each end. */
export const framesPerStep = (steps: number, duration: number) => Math.max(8, (duration - 30) / (steps + 1));

const Written: React.FC<SceneInput<WrittenP>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const layout = writtenLayout(props.method, props.a, props.b);
  const per = framesPerStep(layout.steps, durationInFrames);
  const at = (step: number) => 10 + step * per;
  const upTo = Math.floor((frame - 10) / per);
  const done = upTo >= layout.steps;
  const caption = props.caption === "none" ? undefined : `${props.a} ${SIGN[props.method]} ${props.b} = ${done ? layout.answer : "…"}`;
  return (
    <Stage caption={caption}>
      <svg x={140} y={20} width={SCENE_W - 280} height={SCENE_H - 140}>
        <WrittenSVG layout={layout} upTo={Math.max(0, upTo)} fade={(st) => interpolate(frame, [at(st), at(st) + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </svg>
    </Stage>
  );
};

export const scenes = [
  defineScene<WrittenP>({
    name: "Written",
    description:
      "A written method worked step by step, UK layout: add / sub (columns, exchange marks), short-mul / long-mul (placeholder 0), short-div (bus stop) / long-div. Caption: the calculation (or none).",
    params: s.custom("Written params", (v, p) => {
      const w = v as Partial<WrittenP>;
      if (typeof w !== "object" || w === null) return [`${p}: expected {method, a, b}`];
      const extra = Object.keys(w).filter((k) => !["method", "a", "b", "caption"].includes(k));
      if (extra.length) return [`${p}: unknown ${extra.join(", ")}`];
      if (w.caption !== undefined && w.caption !== "sum" && w.caption !== "none") return [`${p}.caption: "sum" or "none"`];
      return writtenProblems(String(w.method), w.a, w.b).map((m) => `${p}: ${m}`);
    }),
    component: Written,
  }),
];

