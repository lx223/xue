// Pip's dances for a right answer, in any costume. Which one comes next is decided in src/core/pip/moves.ts.
// Each has about two seconds to be recognised, so the moves are big and the beat is quick.
import type { DanceId } from "../core/pip/moves";
import type { Vec } from "./parts";
import type { Strike } from "./poses";

const { PI, sin, abs, max, min, floor } = Math;
/** Beats a second. */
const TEMPO = 2.5;
/** From -1 to 1 and back in two beats, with a short stop at each end: dancers hit a pose, they don't drift through it. */
const swing = (t: number) => max(-1, min(1, 1.7 * sin(t * PI * TEMPO)));
/** 0 on the beat, 1 between beats. */
const bounce = (t: number) => abs(sin(t * PI * TEMPO));
const mix = (a: Vec, b: Vec, k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** What each one does, `t` seconds after it starts. Like the costumes' poses, they must look right at any moment. */
export const STEPS: Record<DanceId, (t: number) => Strike> = {
  // Point up to the ceiling, then down across the tummy.
  disco: (t) => {
    const k = (swing(t) + 1) / 2;
    return {
      up: 0.05 * bounce(t),
      side: 0.07 * swing(t),
      lean: -0.13 * swing(t),
      turn: 0.22 * swing(t),
      held: { from: [-0.86, -0.34, 0.2], to: [-1.14, -0.4, 0.42] },
      free: { from: [0.88, -0.14, 0.34], to: mix([0.3, -0.52, 1], [1.22, 0.66, 0.4], k) },
      feet: [0.1 * max(0, swing(t)), 0],
    };
  },
  // Both arms swing one way while the hips go the other.
  floss: (t) => {
    const s = swing(t);
    const k = (s + 1) / 2;
    return {
      up: 0.03 * bounce(t),
      side: -0.1 * s,
      lean: 0.12 * s,
      held: { from: [-0.86, -0.32, 0.3], to: mix([-1.26, -0.36, 0.1], [-0.38, -0.5, 0.98], k) },
      free: { from: [0.86, -0.32, 0.3], to: mix([0.38, -0.5, 0.98], [1.26, -0.36, 0.1], k) },
      empty: true, // it takes both arms
    };
  },
  // Down and up again, the top going one way and the feet the other.
  twist: (t) => {
    const s = swing(t);
    const low = 0.5 - 0.5 * sin(t * PI * 0.5 * TEMPO);
    return {
      turn: 0.5 * s,
      squat: 0.13 * low,
      lean: 0.06 * sin(t * PI * 0.5 * TEMPO),
      held: { from: [-0.86, -0.26, 0.34], to: [-1.08, -0.22, 0.72] },
      free: { from: [0.86, -0.26, 0.34], to: [1.08, -0.22, 0.72] },
      heels: -0.4 * s,
    };
  },
  // One stiff move on each beat, then quite still until the next.
  robot: (t) => {
    const beat = floor(t * TEMPO);
    const k = min(1, (t * TEMPO - beat) * 5);
    const at = <K extends keyof (typeof ROBOT)[number]>(what: K) => [ROBOT[(beat + 3) % 4][what], ROBOT[beat % 4][what]] as const;
    const number = (what: "turn" | "lean") => at(what)[0] + (at(what)[1] - at(what)[0]) * k;
    return {
      turn: number("turn"),
      lean: number("lean"),
      held: { from: [-0.88, -0.24, 0.24], to: mix(...at("held"), k) },
      free: { from: [0.88, -0.24, 0.24], to: mix(...at("free"), k) },
    };
  },
  // Flap, flap, and peck.
  chicken: (t) => {
    const flap = abs(sin(t * PI * TEMPO * 1.5));
    return {
      up: 0.09 * flap,
      bow: 0.06 + 0.12 * bounce(t / 2),
      turn: 0.2 * sin(t * PI * 0.5 * TEMPO),
      held: { from: [-0.88, -0.2, 0.2], to: [-1.24, -0.42 + 0.5 * flap, 0.22] },
      free: { from: [0.88, -0.2, 0.2], to: [1.24, -0.42 + 0.5 * flap, 0.22] },
      feet: [0.12 * max(0, swing(t)), 0.12 * max(0, -swing(t))],
      flap: 4,
    };
  },
};

const UP: [Vec, Vec] = [[-1.2, 0.3, 0.36], [1.2, 0.3, 0.36]];
const DOWN: [Vec, Vec] = [[-1.16, -0.66, 0.3], [1.16, -0.66, 0.3]];
const AHEAD: [Vec, Vec] = [[-0.92, -0.16, 0.95], [0.92, -0.16, 0.95]];
const ROBOT = [
  { held: UP[0], free: DOWN[1], turn: 0.3, lean: 0.07 },
  { held: AHEAD[0], free: AHEAD[1], turn: 0, lean: 0 },
  { held: DOWN[0], free: UP[1], turn: -0.3, lean: -0.07 },
  { held: AHEAD[0], free: UP[1], turn: 0.15, lean: 0 },
];
