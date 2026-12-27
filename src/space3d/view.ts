// What a picture of space is made of, and where each thing lands on the screen. Both ways of drawing it use this: with three.js (paint.ts) and flat (FlatSpace.tsx).
export type V = readonly [number, number, number];

export type Skin = "earth" | "moon" | "sun" | "mercury" | "venus" | "mars" | "jupiter" | "saturn" | "uranus" | "neptune" | "cloud" | "leaves" | "sea" | "lamp" | "clay";
export type Thing =
  /** `spin`: turned about its own axis, in radians. `lit`: by the light of the scene; otherwise evenly bright. */
  | { k: "ball"; at: V; r: number; skin: Skin; spin?: number; lit?: boolean; tint?: string }
  /** The hoop of a path. `wide` is how thick it is. */
  | { k: "ring"; at: V; r: number; up?: V; colour: string; wide: number; o?: number }
  /** Saturn's rings. */
  | { k: "rings"; at: V; r: number }
  | { k: "line"; from: V; to: V; colour: string; wide: number; o?: number }
  /** A flat shape with straight sides, seen from both sides. */
  | { k: "face"; pts: V[]; colour: string; o?: number }
  | { k: "cone"; from: V; to: V; r0: number; r1: number; colour: string; o?: number }
  | { k: "glow"; at: V; size: number; colour: string; o?: number }
  /** One star, `size` in pixels on a picture 400 pixels high. */
  | { k: "dot"; at: V; size: number; colour: string; o?: number }
  /** The starry background, turned about the axis through the North Star. */
  | { k: "stars"; o: number; turn?: number; axis?: V }
  /** Pip, `size` high, standing with their head towards `up` and looking `ahead`. */
  | { k: "pip"; at: V; up: V; ahead: V; size: number };

export interface Eye {
  at: V;
  to: V;
  up?: V;
  /** How much it sees from top to bottom, in degrees. */
  fov: number;
}
export interface Frame {
  /** Pictures with another id are other places: the eye doesn't fly from one to the other. */
  id: string;
  sky: string;
  eye: Eye;
  light?: { at: V; strong?: number; dim?: number };
  /** For the flat drawing: the later ones are on top. */
  things: Thing[];
  names?: { text: string; at: V; quiet?: boolean }[];
  /** Places to tap, and what a tap does. */
  spots?: { do: string; text: string; at: V; made?: boolean }[];
}

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => add(a, b, -1);
export const times = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const size = (a: V) => Math.hypot(...a);
export const unit = (a: V): V => times(a, 1 / (size(a) || 1));
export const mix = (a: V, b: V, k: number): V => add(times(a, 1 - k), b, k);

/** The eye's own axes: right, up and forward. */
export function axes({ at, to, up = [0, 1, 0] }: Eye): [V, V, V] {
  const ahead = unit(sub(to, at));
  const right = unit(cross(ahead, up));
  return [right, cross(right, ahead), ahead];
}

export interface Spot {
  /** From −1 on the left to 1 on the right, and from −1 at the bottom to 1 at the top. */
  x: number;
  y: number;
  /** How far in front of the eye. */
  deep: number;
  /** How big something one unit wide looks here, as a share of half the picture's height. */
  scale: number;
}
/** Where a point lands on a picture that is `aspect` times as wide as it is high. Undefined when it is behind the eye. */
export function project(eye: Eye, aspect: number, p: V): Spot | undefined {
  const [right, up, ahead] = axes(eye);
  const v = sub(p, eye.at);
  const deep = dot(v, ahead);
  if (deep < 0.02) return undefined;
  const scale = 1 / (Math.tan((eye.fov * Math.PI) / 360) * deep);
  return { x: (dot(v, right) * scale) / aspect, y: dot(v, up) * scale, deep, scale };
}
/** The point on level ground (`height` high) that is seen at this place on the picture. */
export function ground(eye: Eye, aspect: number, x: number, y: number, height = 0): V | undefined {
  const [right, up, ahead] = axes(eye);
  const t = Math.tan((eye.fov * Math.PI) / 360);
  const ray = add(add(ahead, right, x * t * aspect), up, y * t);
  const k = (height - eye.at[1]) / ray[1];
  return k > 0 && Number.isFinite(k) ? add(eye.at, ray, k) : undefined;
}

/** Part of the way from one eye to another. */
export const between = (a: Eye, b: Eye, k: number): Eye => ({ at: mix(a.at, b.at, k), to: mix(a.to, b.to, k), up: unit(mix(a.up ?? [0, 1, 0], b.up ?? [0, 1, 0], k)), fov: a.fov + (b.fov - a.fov) * k });

/** Between two colours, `#rrggbb`. */
export function blend(a: string, b: string, k: number): string {
  const part = (c: string, i: number) => Number.parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * Math.min(1, Math.max(0, k))).toString(16).padStart(2, "0")).join("")}`;
}
