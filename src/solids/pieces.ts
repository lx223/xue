// Turns the solids, nets and cube models of src/core/solids into pieces to draw.
import type { CubeAt } from "../core/solids/cubes";
import type { V3 } from "../core/solids/geometry";
import type { Solid } from "../core/solids/solids";
import type { Piece } from "./Turn3D";

export const BLUE = "#6fb1ff";
/** The side of a net that ends up inside. */
export const INSIDE = "#ffe08a";
export const MARKED = "#ff8f3c";
export const LINE = "#1e3a8a";

export const solidPieces = (solid: Solid): Piece[] => {
  const curved = new Set(solid.pieces.map((p) => p.face).filter((f, i, all) => all.indexOf(f) !== i));
  return solid.pieces.map((p, i) => ({ key: `${i}`, corners: p.corners, colour: BLUE, line: curved.has(p.face) ? undefined : LINE }));
};

/** Each layer has its own colour, so they can be told apart. */
export const LAYERS = ["#6fb1ff", "#ffb45e", "#7fd8a4", "#f59bc0", "#b9a5f5", "#ffd84d"];

const SIDES: { step: [number, number, number]; corners: V3[] }[] = [
  { step: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { step: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { step: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { step: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { step: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { step: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

/** `gap`: how far apart the layers are lifted. Faces hidden between two cubes are left out. */
export function cubePieces(cubes: CubeAt[], gap = 0): Piece[] {
  const at = ({ col, layer, row }: CubeAt) => `${col},${layer},${row}`;
  const taken = new Set(cubes.map(at));
  return cubes.flatMap((c) =>
    SIDES.flatMap(({ step: [x, y, z], corners }, i): Piece[] => {
      if (!(y && gap) && taken.has(at({ col: c.col + x, layer: c.layer + y, row: c.row + z }))) return [];
      return [{ key: `${at(c)},${i}`, corners: corners.map(([a, b, d]): V3 => [c.col + a, c.layer * (1 + gap) + b, c.row + d]), colour: LAYERS[c.layer % LAYERS.length], line: LINE }];
    }),
  );
}
