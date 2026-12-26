// A net on the table, some of the way to being folded up.
import type { View } from "../core/solids/geometry";
import { foldNet, type NetFace } from "../core/solids/nets";
import { BLUE, INSIDE, LINE } from "./pieces";
import { type Piece, Turn3D } from "./Turn3D";

interface Props {
  net: NetFace[];
  /** 0 flat, 1 closed. */
  fold: number;
  label: string;
  /** A colour of its own, and what a tap does, for each face. */
  dress?(face: NetFace, i: number): { colour?: string; tap?: Piece["tap"] };
  /** More things lying on the table. */
  also?: Piece[];
  /** The part of the table to show: middle and size. Worked out from the net if left out. */
  frame?: { x: number; z: number; radius: number };
  from?: View;
}

export function NetView({ net, fold, label, dress, also = [], frame, from = { round: 18, up: 52 } }: Props) {
  const folded = foldNet(net, fold);
  const { x, z, radius } = frame ?? frameOf(net);
  const size = Math.max(...folded.flat().map((p) => Math.hypot(...p))) * 0.8; // of the solid, as it closes
  const pieces = net.map((face, i): Piece => {
    const { colour, tap } = dress?.(face, i) ?? {};
    return { key: `${i}`, corners: folded[i], colour: colour ?? INSIDE, back: colour ?? BLUE, line: face.curved ? undefined : LINE, text: face.letter, tap };
  });
  return <Turn3D pieces={[...also, ...pieces]} radius={radius + (Math.min(size, radius) - radius) * fold} about={[x * (1 - fold), 0.4 * fold, z * (1 - fold)]} from={from} between={[0, 89]} label={label} />;
}

function frameOf(net: NetFace[]) {
  const all = net.flatMap((f) => f.corners);
  const [xs, zs] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const [x, z] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
  return { x, z, radius: Math.max(...all.map((p) => Math.hypot(p[0] - x, p[1] - z))) };
}
