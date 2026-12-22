// Shared pieces for scenes. A scene = a Remotion component + a param schema, defined with defineScene().
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { ThemeShape } from "../core/content/types";
import type { Schema } from "../core/schema";
import { C } from "../visuals/palette";
import { Cube, ThemeItem } from "../visuals/shapes";

export const SCENE_W = 1280;
export const SCENE_H = 720;
export const FPS = 30;

/** What the Player passes in: the beat's (validated) props and the child's theme shape. */
export interface SceneInput<P = Record<string, unknown>> {
  props: P;
  shape: ThemeShape;
}

export interface SceneDef<P = Record<string, unknown>> {
  name: string;
  description: string;
  /** Checked when packs load: a bad prop fails the content tests instead of silently using a default. */
  params: Schema;
  component: React.FC<SceneInput<P>>;
}

/** Typed helper: the component sees props as P (already validated against `params`). */
export const defineScene = <P,>(d: SceneDef<P>): SceneDef => d as unknown as SceneDef;

export function useSpringAt(delay: number, damping = 14) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping } });
}

export const Stage: React.FC<{ children: React.ReactNode; caption?: React.ReactNode; captionOpacity?: number }> = ({
  children,
  caption,
  captionOpacity = 1,
}) => (
  <AbsoluteFill style={{ background: C.paper, fontFamily: "inherit" }}>
    <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} width="100%" height="100%">
      {children}
      {caption && (
        <text x={SCENE_W / 2} y={SCENE_H - 36} textAnchor="middle" fontSize={52} fontWeight={900} fill={C.ink} opacity={captionOpacity}>
          {caption}
        </text>
      )}
    </svg>
  </AbsoluteFill>
);

export const Item: React.FC<{
  base10: boolean;
  shape: ThemeShape;
  x: number;
  y: number;
  s: number;
  scale?: number;
  opacity?: number;
  rotate?: number;
}> = ({ base10, shape, ...p }) => (base10 ? <Cube {...p} /> : <ThemeItem shape={shape} {...p} />);

/** Shown in place of a scene name the registry doesn't know (validation also flags it). */
export const MissingScene: React.FC<SceneInput> = () => (
  <Stage caption="(scene not available)">
    <rect x={40} y={40} width={SCENE_W - 80} height={SCENE_H - 160} rx={30} fill="none" stroke={C.line} strokeWidth={6} strokeDasharray="20 14" />
  </Stage>
);
