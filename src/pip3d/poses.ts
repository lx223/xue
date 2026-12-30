// How Pip celebrates while dressed up: a fairy flies, a dinosaur stomps. Used for the "wow" mood, so on the well done after a
// right answer too, in turn with dances.ts and greetings.ts. Who Pip is dressed up as comes from playing() in src/core/pip/decorations.ts.
import type { OutfitId } from "../core/pip/decorations";
import type { HandShape } from "./greetings";
import { HAND, type Vec } from "./parts";

/** Where an arm starts and where its paw is, in Pip's units (see parts.ts). Pip's right arm, the one that holds things, is at minus x. */
export interface Reach {
  from: Vec;
  to: Vec;
}

interface Offered {
  shape: HandShape;
  tilt?: number;
  turn?: number;
}

export interface Strike {
  /** How high off the ground, and how far to the side. Pip is cut off by the picture above 0.22. */
  up?: number;
  side?: number;
  /** Tilt to the side and bow forwards, in radians. */
  lean?: number;
  bow?: number;
  /** Which way the body faces, with the feet left where they are, and how far those turn by themselves. In radians. */
  turn?: number;
  heels?: number;
  /** How far the body sinks towards the feet. */
  squat?: number;
  /** The arm that holds things, and how far what it holds tips outwards. */
  held?: Reach;
  tip?: number;
  free?: Reach;
  /** How high each foot is lifted: [held side, free side]. */
  feet?: [number, number];
  /** Hands with fingers in place of the paws: [held side, free side]. Tilted sideways and turned, in radians. */
  hands?: [Offered | undefined, Offered | undefined];
  /** Put down whatever Pip is holding. */
  empty?: boolean;
  /** How fast wings beat. 1 is as usual. */
  flap?: number;
}

const { sin, cos, abs, max } = Math;
export const REST: { held: Reach; free: Reach } = { held: { from: [-0.88, -0.36, 0.16], to: HAND }, free: { from: [0.88, -0.36, 0.16], to: [1.03, -0.66, 0.27] } };
const SHOULDER: Vec = [0.9, -0.2, 0.2];

/** What each one does, `t` seconds after it starts. They must look right at any moment: where nothing moves, only one is seen. */
export const STRIKES: Record<OutfitId, (t: number) => Strike> = {
  // Weightless: drifts and tumbles slowly, arms floating.
  astronaut: (t) => ({
    up: 0.13 + 0.05 * sin(t * 2),
    lean: 0.16 * sin(t * 1.7 + 0.6),
    held: { from: [-0.88, -0.3, 0.16], to: [-1.08, -0.12 + 0.06 * sin(t * 2.4), 0.4] },
    tip: -0.08,
    side: 0.06,
    free: { from: SHOULDER, to: [1.24, 0.02 + 0.1 * sin(t * 2.2 + 1), 0.3] },
    feet: [0.05 + 0.05 * sin(t * 2.6), 0.05 - 0.05 * sin(t * 2.6)],
  }),
  // A jig, waving the telescope.
  pirate: (t) => ({
    up: 0.1 * abs(sin(t * 6)),
    lean: 0.13 * sin(t * 6),
    held: { from: [-0.88, -0.28, 0.2], to: [-1.2, 0.02 + 0.08 * sin(t * 6), 0.34] },
    tip: 0.15 * sin(t * 6),
    free: { from: [0.86, -0.34, 0.2], to: [0.78, -0.62, 0.62] }, // hand on hip
    feet: [0.16 * max(0, sin(t * 6)), 0.16 * max(0, -sin(t * 6))],
  }),
  // Flies, and casts a spell.
  fairy: (t) => ({
    up: 0.15 + 0.05 * sin(t * 4),
    lean: -0.1 + 0.05 * sin(t * 2),
    held: { from: [-0.88, -0.2, 0.2], to: [-1.18 + 0.05 * cos(t * 7), 0.1 + 0.08 * sin(t * 7), 0.4] },
    tip: 0.2 * sin(t * 7),
    free: { from: SHOULDER, to: [1.22, 0.08 + 0.06 * sin(t * 4), 0.2] },
    feet: [0.02, 0.12],
    flap: 5,
  }),
  // Rides the fire wheels, one knee up, with the ring held high.
  nezha: (t) => ({
    up: 0.09 + 0.04 * abs(sin(t * 8)),
    side: 0.09 * sin(t * 3),
    lean: -0.12 - 0.08 * sin(t * 3),
    held: { from: [-0.88, -0.12, 0.2], to: [-1.14, 0.3, 0.34] },
    tip: 0.12 * sin(t * 3),
    free: { from: [0.84, -0.3, 0.34], to: [0.98, -0.2, 0.84] }, // palm out in front
    feet: [0, 0.2],
  }),
  // The Monkey King's lookout: on one leg, a paw over the eyes, the staff in the other.
  wukong: (t) => ({
    up: 0.05 + 0.03 * abs(sin(t * 5)),
    lean: -0.1 + 0.06 * sin(t * 2.5),
    held: { from: [-0.88, -0.26, 0.2], to: [-1.2, -0.08, 0.36] },
    tip: 0.1,
    free: { from: [0.97, 0.22, 0.42], to: [0.66, 0.69, 0.74] },
    feet: [0, 0.24],
  }),
  // A curtsy.
  princess: (t) => ({
    up: 0.03 + 0.03 * sin(t * 3),
    lean: 0.05 * sin(t * 3),
    bow: 0.1 + 0.07 * sin(t * 3),
    held: { from: [-0.9, -0.3, 0.2], to: [-1.12, -0.18, 0.44] },
    free: { from: [0.9, -0.32, 0.2], to: [1.26, -0.42, 0.3] },
    feet: [0, 0.08],
  }),
  // A paw on the heart and the sceptre up.
  prince: (t) => ({
    up: 0.04 * abs(sin(t * 4)),
    bow: 0.05 + 0.05 * sin(t * 3),
    held: { from: [-0.88, -0.18, 0.2], to: [-1.16, 0.14 + 0.04 * sin(t * 4), 0.36] },
    free: { from: [0.86, -0.32, 0.42], to: [0.42, -0.4, 0.92] },
  }),
  // Stomps, claws out.
  dinosaur: (t) => ({
    up: 0.05 * abs(sin(t * 5)),
    lean: 0.14 * sin(t * 5),
    held: { from: [-0.86, -0.22, 0.4], to: [-1.1, -0.04 + 0.06 * sin(t * 10), 0.7] },
    free: { from: [0.86, -0.22, 0.4], to: [0.98, 0.02 - 0.06 * sin(t * 10), 0.78] },
    feet: [0.2 * max(0, sin(t * 5)), 0.2 * max(0, -sin(t * 5))],
  }),
};

/** The moment that is shown where nothing moves. */
export const STILL_AT = 0.9;
