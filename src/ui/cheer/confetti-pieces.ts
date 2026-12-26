// Where each piece of confetti is at any moment. No state: the same time always gives the same picture.
import type { Rng } from "../../core/util/rng";

/** When the last piece has faded away. */
export const CONFETTI_MS = 2000;
const FADE_MS = 500;
const COLOURS = ["#f59e0b", "#ef4444", "#3b82f6", "#22c55e", "#a855f7", "#ec4899", "#14b8a6"];
const SHAPES = ["strip", "dot", "star"] as const;
/** The bottom corners, aimed inwards, and the middle, aimed all round. As shares of the screen; angles in turns from straight up. */
const CANNONS = [
  { x: 0, y: 1, aim: 0.09, spread: 0.07, power: 2.3, pieces: 70 },
  { x: 1, y: 1, aim: -0.09, spread: 0.07, power: 2.3, pieces: 70 },
  { x: 0.5, y: 0.45, aim: 0, spread: 0.5, power: 1.1, pieces: 60 },
];
/** Fractions of the screen's height: pull per second², and how fast the air slows a piece down. */
const GRAVITY = 1.1;
const DRAG = 2.4;

export interface Piece {
  shape: (typeof SHAPES)[number];
  colour: string;
  /** In pixels on a phone. Bigger screens get bigger pieces. */
  size: number;
  from: { x: number; y: number };
  /** Speed at the start, in screen heights a second. */
  vx: number;
  vy: number;
  /** Turns a second, flat and head over heels. */
  spin: number;
  flip: number;
}

export function throwConfetti(rng: Rng): Piece[] {
  const between = (a: number, b: number) => a + (b - a) * rng.next();
  return CANNONS.flatMap(({ x, y, aim, spread, power, pieces }) =>
    Array.from({ length: pieces }, () => {
      const angle = (aim + between(-spread, spread)) * 2 * Math.PI;
      const speed = power * between(0.45, 1.6);
      return {
        shape: rng.pick(SHAPES),
        colour: rng.pick(COLOURS),
        size: between(9, 18),
        from: { x, y },
        vx: Math.sin(angle) * speed,
        vy: -Math.cos(angle) * speed,
        spin: between(-1.5, 1.5),
        flip: between(0.8, 2.4),
      };
    }),
  );
}

const PHONE_PX = 400;

/** Where a piece is after `ms`, on a screen of this size. `flat` is how much of its face shows, from -1 to 1. */
export function pieceAt(p: Piece, ms: number, screen: { width: number; height: number }) {
  const t = ms / 1000;
  const slowed = (1 - Math.exp(-DRAG * t)) / DRAG; // how far 1 a second gets you, with the air in the way
  const fall = (GRAVITY / DRAG) * (t - slowed);
  return {
    x: p.from.x * screen.width + p.vx * slowed * screen.height,
    y: (p.from.y + p.vy * slowed + fall) * screen.height,
    size: p.size * Math.max(1, Math.min(screen.width, screen.height) / PHONE_PX) ** 0.7,
    turn: p.spin * t * 2 * Math.PI,
    flat: Math.cos(p.flip * t * 2 * Math.PI),
    alpha: Math.max(0, Math.min(1, (CONFETTI_MS - ms) / FADE_MS)),
  };
}
