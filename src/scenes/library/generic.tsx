// Parameterised scene templates usable by any unit: show any Visual, a big caption, number-line jumps.
// These take the same Visual data as widgets, so a new representation added to views.tsx is
// immediately usable in episodes via the Show scene.
import { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Visual } from "../../core/content/types";
import { VISUAL_SCHEMA } from "../../core/content/schemas";
import { s } from "../../core/schema";
import { C } from "../../visuals/palette";
import { ArraySVG, BlocksSVG, ChartSVG, NumberLineSVG, ObjectsSVG, PartWholeSVG, TenFrameSVG, VisualView } from "../../visuals/views";
import { defineScene, SCENE_H, SCENE_W, Stage, useSpringAt, type SceneInput } from "../common";
import { fractionText, lineNum, lineValue, type LineValue } from "../../core/content/line-values";

/** Visuals drawn natively in the stage SVG (with pop-in animation). Every other kind goes through VisualView. */
export const NATIVE_SCENE_VISUALS = new Set([
  "none", "blocks", "chart", "part_whole", "equation", "number", "words", "text", "number_line", "ten_frame", "objects", "array",
]);

/** Draws a Visual inside the 1280×720 stage (SVG-native, so it animates inside Remotion). */
function VisualInScene({ v, t }: { v: Visual; t: number }) {
  const box = { x: 140, y: 50, w: SCENE_W - 280, h: SCENE_H - 190 };
  const pop = (i: number) => Math.max(0, Math.min(1, t * 12 - i * 0.4));
  const frame = (child: React.ReactNode) => (
    <svg x={box.x} y={box.y} width={box.w} height={box.h}>
      {child}
    </svg>
  );
  const big = (text: string, size = 150) => (
    <text x={SCENE_W / 2} y={SCENE_H / 2} textAnchor="middle" fontSize={size} fontWeight={900} fill={C.ink} opacity={t}>
      {text}
    </text>
  );
  switch (v.kind) {
    case "none":
      return null;
    case "blocks":
      return frame(<BlocksSVG hundreds={v.hundreds} tens={v.tens} ones={v.ones} pop={pop} />);
    case "chart":
      return frame(<ChartSVG hundreds={v.hundreds} tens={v.tens} ones={v.ones} digits={v.digits} highlight={v.highlight} pop={pop} digitOpacity={t} />);
    case "part_whole":
      return frame(<PartWholeSVG whole={v.whole} parts={v.parts} lineProgress={t} partOpacity={t} />);
    case "equation":
      return big(v.parts.map((p) => (p === null ? "?" : p)).join(" "), 120);
    case "number":
      return big(String(v.n), 220);
    case "words":
      return big(`“${v.text}”`, 96);
    case "text":
      return big(v.text, 64);
    case "number_line":
      return frame(<NumberLineSVG {...v} />);
    case "ten_frame":
      return frame(<TenFrameSVG filled={Math.round(v.filled * Math.min(1, t * 1.5))} frames={v.frames ?? Math.max(1, Math.ceil(v.filled / 10))} />);
    case "objects":
      return frame(<ObjectsSVG count={Math.round(v.count * Math.min(1, t * 1.5))} shape={v.shape} groups={v.groups} />);
    case "array":
      return frame(<ArraySVG rows={v.rows} cols={v.cols} />);
    default:
      return null;
  }
}

const BOX = { w: 1060, h: 560 };

/** Scales its content (drawn at the size widgets use) up or down to fill the stage box. */
function FitBox({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-measures after every render on purpose; the 0.01 check stops the loop
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !el.offsetWidth || !el.offsetHeight) return;
    const next = Math.min(BOX.w / el.offsetWidth, BOX.h / el.offsetHeight, 2.6);
    if (Math.abs(next - k) > 0.01) setK(next);
  });
  return (
    <div ref={ref} className="scene-fit" style={{ transform: `scale(${k})` }}>
      {children}
    </div>
  );
}

/**
 * What the Show scene draws at animation progress t (0→1). Native kinds animate inside the stage SVG; every
 * other representation in src/visuals (clock, coins, fractions, charts, shapes, table, diagram, row, …) is the
 * same component the widgets use, laid out in an HTML layer over the stage and faded in. Exported for tests.
 */
export function ShowContent({ visual, caption, t, cap = 1 }: { visual: Visual; caption?: string; t: number; cap?: number }) {
  const native = NATIVE_SCENE_VISUALS.has(visual.kind);
  return (
    <AbsoluteFill>
      <Stage caption={caption} captionOpacity={cap}>
        {native && (
          <g opacity={Math.min(1, t * 1.4)}>
            <VisualInScene v={visual} t={t} />
          </g>
        )}
      </Stage>
      {!native && (
        <div className="scene-visual" data-kind={visual.kind} style={{ opacity: Math.min(1, t * 1.4), transform: `scale(${0.92 + 0.08 * Math.min(1, t)})` }}>
          <FitBox>
            <VisualView visual={visual} />
          </FitBox>
        </div>
      )}
    </AbsoluteFill>
  );
}

type ShowP = { visual: Visual; caption?: string };
const Show: React.FC<SceneInput<ShowP>> = ({ props }) => {
  const t = useSpringAt(4, 16);
  const cap = useSpringAt(30, 20);
  return <ShowContent visual={props.visual} caption={props.caption} t={t} cap={cap} />;
};

type CaptionP = { text: string; sub?: string };
const Caption: React.FC<SceneInput<CaptionP>> = ({ props }) => {
  const t = useSpringAt(3, 12);
  const sub = useSpringAt(25, 18);
  return (
    <Stage>
      <g textAnchor="middle" fontWeight={900}>
        <text x={SCENE_W / 2} y={330} fontSize={props.text.length > 16 ? 96 : 150} fill={C.ink} opacity={t}>
          {props.text}
        </text>
        {props.sub && (
          <text x={SCENE_W / 2} y={470} fontSize={56} fill={C.soft} opacity={sub}>
            {props.sub}
          </text>
        )}
      </g>
    </Stage>
  );
};

type JumpP = {
  min: number;
  max: number;
  start: LineValue;
  jumps: LineValue[];
  step?: number;
  labelEvery?: number;
  denominator?: number;
  mixed?: boolean;
  /** Round 9: "sum" (default) writes the calculation; "land" only where the hops land; "none" nothing (KPs without symbols). */
  caption?: "sum" | "land" | "none";
  /** Round 9: false hides the "+1" over each hop (no symbols). */
  hopLabels?: boolean;
};
const NumberLineJump: React.FC<SceneInput<JumpP>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { min, max } = props;
  // fraction mode (round 8): start and jumps may be "2/7"; labels and the caption are written as fractions
  const d = props.denominator;
  const start = lineNum(props.start);
  const jumps = props.jumps.map(lineNum);
  const say = (v: number) => (d ? fractionText(v, d, props.mixed) : String(v));
  const W = SCENE_W - 140;
  const x0 = 70 + (W * 50) / 1000;
  const x1 = 70 + (W * 950) / 1000;
  const X = (v: number) => x0 + ((v - min) / (max - min || 1)) * (x1 - x0);
  const lineY = 70 + (440 * 110) / 200;
  let at = start;
  const hops = jumps.map((j, i) => {
    const from = at;
    at += j;
    const p = spring({ frame: frame - 12 - i * 22, fps, config: { damping: 16 } });
    return { from, to: at, p, j };
  });
  const cur = hops.reduce((v, h) => (h.p > 0.5 ? h.to : v), start);
  return (
    <Stage
      caption={
        props.caption === "none"
          ? undefined
          : props.caption === "land"
            ? say(cur)
            : `${say(start)}${jumps.map((j) => (j >= 0 ? ` + ${say(j)}` : ` − ${say(-j)}`)).join("")} = ${Math.abs(cur - at) < 1e-9 ? say(at) : "…"}`
      }
    >
      <svg x={70} y={70} width={W} height={440} viewBox="0 0 1000 200" preserveAspectRatio="none">
        <NumberLineSVG min={min} max={max} step={props.step} labelEvery={props.labelEvery} denominator={d} mixed={props.mixed} />
      </svg>
      {hops.map((h, i) => {
        const xa = X(h.from);
        const xb = X(h.from + (h.to - h.from) * h.p);
        const mid = (xa + xb) / 2;
        const rise = Math.min(160, Math.abs(xb - xa) * 0.6 + 30);
        return h.p > 0.01 ? (
          <g key={i}>
            <path d={`M ${xa} ${lineY - 10} Q ${mid} ${lineY - rise} ${xb} ${lineY - 10}`} fill="none" stroke={C.gold} strokeWidth={7} strokeLinecap="round" />
            {props.hopLabels !== false && <text x={(xa + X(h.to)) / 2} y={lineY - rise / 2 - 30} textAnchor="middle" fontSize={40} fontWeight={900} fill={C.gold} opacity={interpolate(h.p, [0.6, 1], [0, 1], { extrapolateLeft: "clamp" })}>
              {h.j > 0 ? `+${say(h.j)}` : `−${say(-h.j)}`}
            </text>}
          </g>
        ) : null;
      })}
      <circle cx={X(cur)} cy={lineY} r={20} fill={C.one} stroke={C.oneDark} strokeWidth={5} />
    </Stage>
  );
};

export const scenes = [
  defineScene<ShowP>({
    name: "Show",
    description: "Any Visual in src/visuals (place value, number line, clock, coins, fractions, measures, charts, shapes, table, diagram, row, …), animated in.",
    params: s.obj({ visual: VISUAL_SCHEMA, caption: s.opt(s.str()) }),
    component: Show,
  }),
  defineScene<CaptionP>({
    name: "Caption",
    description: "A big line of text or a number sentence, with an optional smaller line under it.",
    params: s.obj({ text: s.text(), sub: s.opt(s.str()) }),
    component: Caption,
  }),
  defineScene<JumpP>({
    name: "NumberLineJump",
    description:
      "Hops along a number line from start by each jump (negative = back). With denominator, values may be fractions (\"2/7\") and labels are fractions. caption: \"sum\" (default, the calculation) | \"land\" (the number reached) | \"none\"; hopLabels: false hides \"+1\" (KPs without symbols).",
    params: s.obj({
      min: s.num(),
      max: s.num(),
      start: lineValue,
      jumps: s.arr(lineValue, 1, 10),
      step: s.opt(s.num({ min: 0 })),
      labelEvery: s.opt(s.num({ min: 0 })),
      denominator: s.opt(s.int(2, 24)),
      mixed: s.opt(s.bool()),
      caption: s.opt(s.str(["sum", "land", "none"])),
      hopLabels: s.opt(s.bool()),
    }),
    component: NumberLineJump,
  }),
];
