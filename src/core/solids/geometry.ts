// Points in space, and a camera that goes round them. y is up. No drawing here: see src/solids.

export type V3 = [number, number, number];

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => times(a, 1 / (Math.hypot(...a) || 1));
export const middle = (ps: V3[]): V3 => times(ps.reduce(add, [0, 0, 0]), 1 / ps.length);

/** Which way a flat face looks: towards you when its corners go anticlockwise. */
export const facing = (ps: V3[]): V3 => unit(cross(sub(ps[1], ps[0]), sub(ps[2], ps[0])));

/** Turn a point round the line through `a` and `b`, by `angle` radians. */
export function turnRound(p: V3, a: V3, b: V3, angle: number): V3 {
  const k = unit(sub(b, a));
  const v = sub(p, a);
  const c = Math.cos(angle);
  return add(a, add(add(times(v, c), times(cross(k, v), Math.sin(angle))), times(k, dot(k, v) * (1 - c))));
}

/** Where you look from, in degrees: `round` the side, and `up` from level (0) to straight above (90). */
export interface View {
  round: number;
  up: number;
}

export interface Seen {
  x: number;
  y: number;
}

/** A camera looking at the middle of a scene `radius` big, so that all of it fits in a circle of radius 100. */
export function camera({ round, up }: View, radius: number) {
  const [r, u] = [round, up].map((d) => (d * Math.PI) / 180);
  const out: V3 = [Math.sin(r) * Math.cos(u), Math.sin(u), Math.cos(r) * Math.cos(u)]; // from the middle to the eye
  const right: V3 = [Math.cos(r), 0, -Math.sin(r)];
  const top = cross(out, right);
  const far = radius * 6.5;
  const eye = times(out, far);
  const scale = (100 / radius) * Math.sqrt(1 - (radius / far) ** 2); // the edge of a ball looks a little bigger, being nearer
  return {
    eye,
    right,
    top,
    see: (p: V3): Seen => {
      const near = far / (far - dot(p, out));
      return { x: dot(p, right) * near * scale, y: -dot(p, top) * near * scale };
    },
    /** How far away a point is. */
    away: (p: V3) => Math.hypot(...sub(p, eye)),
    /** Is this face turned towards the eye? */
    sees: (ps: V3[]) => dot(facing(ps), sub(eye, ps[0])) > 0,
  };
}
export type Camera = ReturnType<typeof camera>;
