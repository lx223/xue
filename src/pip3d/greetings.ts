// Greetings that Pip offers after a right answer, for the child to join in with by tapping: a high five, a fist bump and so on.
// Which one comes next is decided in src/core/pip/moves.ts.
import { type Group, type Material, Mesh } from "three";
import type { Greeting } from "../core/pip/moves";
import { ball, clay, group, tube, type Vec } from "./parts";
import type { Strike } from "./poses";

const { PI, sin, exp, min } = Math;
/** 0 to 1 and back again, once, starting straight away. */
const knock = (s: number) => (s < 0.36 ? sin((s / 0.36) * PI) : 0);

/** What each one does, `t` seconds after it starts and `met` seconds after the child joined in. */
export const OFFERS: Record<Greeting["id"], (t: number, met?: number) => Strike> = {
  "high-five": (t, met) => ({
    up: met === undefined ? 0.02 : 0.18 * knock(met / 1.6),
    lean: -0.08,
    turn: -0.12,
    free: { from: [0.86, -0.12, 0.4], to: [1, 0.3 + (met === undefined ? 0.04 * sin(t * 6) : 0), 1.02 + 0.3 * knock(met ?? 1)] },
    hands: [undefined, { shape: "palm", tilt: -0.12 }],
    empty: true,
  }),
  "fist-bump": (t, met) => ({
    lean: 0.05,
    turn: 0.12,
    held: { from: [-0.86, -0.28, 0.42], to: [-0.5, -0.12 + (met === undefined ? 0.03 * sin(t * 6) : 0), 1.12 + 0.3 * knock(met ?? 1)] },
    // Bump, then the fingers burst open.
    hands: [{ shape: met !== undefined && met > 0.3 ? "palm" : "fist" }, undefined],
    empty: true,
  }),
  handshake: (t, met) => ({
    lean: 0.05,
    bow: 0.05,
    turn: 0.2,
    held: { from: [-0.86, -0.3, 0.42], to: [-0.34, -0.3 + (met === undefined ? 0.02 * sin(t * 5) : 0.16 * sin(met * 20) * exp(-met * 1.2)), 1.2] },
    hands: [{ shape: "side" }, undefined],
    empty: true,
  }),
  // 抱拳: the right fist against the left palm, and a bow.
  salute: (_t, met) => {
    const k = min(1, (met ?? 0) * 5);
    return {
      bow: 0.02 + 0.26 * k,
      held: { from: [-0.84, -0.26, 0.5], to: [-0.17, -0.4 + 0.16 * k, 1.08] },
      free: { from: [0.84, -0.26, 0.5], to: [0.19, -0.38 + 0.16 * k, 1.1] },
      hands: [{ shape: "fist" }, { shape: "palm", tilt: 0.1, turn: -0.75 }],
      empty: true,
    };
  },
  // 恭喜: the left hand around the right fist, shaken gently up and down.
  "gong-xi": (t, met) => {
    const y = -0.38 + (met === undefined ? 0.05 * sin(t * 9) : 0.1 * sin(met * 20));
    return {
      bow: met === undefined ? 0.04 : 0.16,
      lean: 0.05 * sin(t * 4.5),
      held: { from: [-0.84, -0.26, 0.5], to: [-0.1, y, 1.04] },
      free: { from: [0.84, -0.26, 0.5], to: [0.08, y, 1.14] },
      hands: [{ shape: "fist" }, { shape: "wrap" }],
      empty: true,
    };
  },
};

export type HandShape = "palm" | "fist" | "side" | "wrap";
export interface Hands {
  root: Group;
  /** Which shape to show, if any, in the same stuff as the paw it stands in for. */
  show(shape: HandShape | undefined, stuff: Material | Material[]): void;
}

/** Bigger than Pip's paws, with fingers, so that the child can see what is being offered. `s` is -1 for Pip's right hand, 1 for the left. */
export function buildHands(s: -1 | 1): Hands {
  const skin = clay("#ffffff"); // painted by show()
  const pad = clay("#ffb3bd");
  const finger = (at: Vec, r: Vec, lean = 0) => ball(r, skin, at, [0, 0, lean]);
  // The thumb is on the side nearer the middle when the palm faces the child.
  const palm = group(
    ball([0.2, 0.19, 0.1], skin),
    ...[-1.5, -0.5, 0.5, 1.5].map((i) => finger([i * 0.105, 0.225 - Math.abs(i) * 0.03, 0], [0.062, 0.13, 0.07], -i * 0.14)),
    finger([-s * 0.22, 0.02, 0.01], [0.066, 0.12, 0.07], s * 0.95),
    ball([0.115, 0.095, 0.03], pad, [0, -0.03, 0.09]),
    ...[-1.5, -0.5, 0.5, 1.5].map((i) => ball([0.038, 0.05, 0.02], pad, [i * 0.11, 0.25 - Math.abs(i) * 0.03, 0.062])),
  );
  const line = clay("#000000", { transparent: true, opacity: 0.28 });
  const knuckles = [-1, 0, 1].map((i) => tube([[i * 0.095, 0.13, 0.15], [i * 0.1, 0.03, 0.2], [i * 0.095, -0.07, 0.165]], 0.011, line));
  const fist = group(ball([0.22, 0.185, 0.19], skin), ...knuckles, finger([-s * 0.1, -0.13, 0.15], [0.12, 0.055, 0.06], -s * 0.1));
  // Held out to be shaken: fingers together, thumb on top.
  const side = group(ball([0.2, 0.17, 0.11], skin), ...[0, 1, 2, 3].map((i) => finger([-s * 0.22, 0.1 - i * 0.068, 0], [0.16, 0.045, 0.075])), finger([-s * 0.05, 0.2, 0.02], [0.07, 0.12, 0.07], s * 0.45));
  // Fingers around the other hand.
  const wrap = group(...[0, 1, 2, 3].map((i) => finger([-s * 0.05, 0.12 - i * 0.08, 0.05], [0.19, 0.05, 0.1])), ball([0.12, 0.18, 0.13], skin, [s * 0.13, 0, 0]), finger([-s * 0.02, 0.2, 0], [0.12, 0.055, 0.07], s * 0.25));
  const shapes = { palm, fist, side, wrap };
  const root = group(...Object.values(shapes));
  const painted: Mesh[] = [];
  root.traverse((o) => o instanceof Mesh && o.material === skin && painted.push(o));
  return {
    root,
    show(shape, stuff) {
      root.visible = !!shape;
      for (const [name, model] of Object.entries(shapes)) model.visible = name === shape;
      if (shape) for (const part of painted) part.material = stuff;
    },
  };
}
