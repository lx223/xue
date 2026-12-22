// The clock a scene draws from. A scene is a pure function of the current frame, so the same component can be
// played (ScenePlayer), shown as a still (SceneStill) or rendered at any moment in a test.
import { spring } from "motion";
import { createContext, use } from "react";

/** Scene timings are written in frames, 30 to a second. Playback draws at the screen's own rate, so `frame` is often fractional. */
export const FPS = 30;

export interface Timeline {
  frame: number;
  /** Length of the beat, in frames. */
  frames: number;
}

export const TimelineContext = createContext<Timeline | null>(null);

export function useTimeline(): Timeline {
  const t = use(TimelineContext);
  if (!t) throw new Error("A scene must be drawn inside <ScenePlayer> or <SceneStill>.");
  return t;
}

export interface SpringOptions {
  /** Lower bounces more. */
  damping: number;
  mass?: number;
}

/** How far a spring has got, `frame` frames after it was let go: 0 before that, past 1 while it overshoots, then 1. */
export function springAt(frame: number, { damping, mass = 1 }: SpringOptions): number {
  if (frame <= 0) return 0;
  return spring({ keyframes: [0, 1], stiffness: 100, damping, mass, velocity: 0 }).next((frame / FPS) * 1000).value;
}

export const useSpringAt = (delay: number, damping = 14) => springAt(useTimeline().frame - delay, { damping });
