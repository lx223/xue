// Models made of centimetre cubes. A model is a plan: how many cubes are stacked on each square of the floor, back row first.

export type Plan = number[][];
export type Box = [wide: number, deep: number, high: number];

export interface CubeAt {
  col: number;
  row: number;
  layer: number;
}

export const cubesOf = (plan: Plan): CubeAt[] => plan.flatMap((line, row) => line.flatMap((n, col) => Array.from({ length: n }, (_, layer) => ({ col, row, layer }))));
export const planVolume = (plan: Plan) => plan.flat().reduce((a, b) => a + b, 0);
export const boxVolume = ([w, d, h]: Box) => w * d * h;
export const boxPlan = ([w, d, h]: Box): Plan => Array.from({ length: d }, () => Array<number>(w).fill(h));
export const sizeOf = (plan: Plan): Box => [Math.max(...plan.map((r) => r.length)), plan.length, Math.max(1, ...plan.flat())];

/** The first `n` cubes of a box that is packed row by row from the back, then layer by layer. */
export const packed = ([w, d]: Box, n: number): CubeAt[] => Array.from({ length: n }, (_, i) => ({ col: i % w, row: Math.floor(i / w) % d, layer: Math.floor(i / (w * d)) }));

/** What a child can put in at once. */
export const SCOOPS = ["cube", "row", "layer"] as const;
export type Scoop = (typeof SCOOPS)[number];
/** How many cubes are in the box after one more scoop. It finishes the row or layer that has been started. */
export function scooped(box: Box, n: number, scoop: Scoop): number {
  const size = scoop === "cube" ? 1 : scoop === "row" ? box[0] : box[0] * box[1];
  return Math.min(boxVolume(box), (Math.floor(n / size) + 1) * size);
}
/** And after one is taken out again. */
export function unscooped(box: Box, n: number, scoop: Scoop): number {
  const size = scoop === "cube" ? 1 : scoop === "row" ? box[0] : box[0] * box[1];
  return Math.max(0, (Math.ceil(n / size) - 1) * size);
}
/** Can the box end up with exactly `to` cubes, using only these scoops? */
export function reaches(box: Box, from: number, to: number, scoops: readonly Scoop[]): boolean {
  const reached = new Set([from]);
  for (const n of reached) for (const x of scoops) if (scooped(box, n, x) <= to) reached.add(scooped(box, n, x));
  return reached.has(to);
}
