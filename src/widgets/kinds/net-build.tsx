// Make a net for a cube: tap a place to put a square there, or a square to take it away. Check folds it up, and squares that
// land on top of each other turn red. Answer: what it folds into (see `foldsInto`), so any net of a cube is right.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import type { V3 } from "../../core/solids/geometry";
import { cellsOf, foldsInto, gridNet, type NetFace, overlaps } from "../../core/solids/nets";
import { NetView } from "../../solids/NetView";
import { BLUE, INSIDE, LINE } from "../../solids/pieces";
import { type Piece, useGlide } from "../../solids/Turn3D";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

const CLASH = "#ef4444";
const FOLD_MS = 1300;

export const widget = defineWidget("net-build", ({ spec, onAnswer }) => {
  const [rows, setRows] = useState(spec.squares);
  const [folded, setFolded] = useState(false);
  const fold = useGlide(folded ? 1 : 0, FOLD_MS);
  const [high, wide] = [rows.length, Math.max(...rows.map((r) => r.length))];
  const put = (row: number, col: number, ch: "#" | ".") => {
    setFolded(false);
    setRows((all) => all.map((line, r) => (r === row ? [...line.padEnd(wide, ".")].map((c, k) => (k === col ? ch : c)).join("") : line)));
  };

  const net = gridNet(rows);
  const cells = cellsOf(rows);
  const clash = overlaps(net);
  const base = net[0]?.cell ?? { row: 0, col: 0 };
  /** A square of the table, as the net sees it: its first square is in the middle. */
  const table = (row: number, col: number, inset = 0): V3[] => {
    const [x, z] = [col - base.col - 0.5, row - base.row - 0.5];
    const [a, b] = [inset, 1 - inset];
    return [[x + a, 0, z + a], [x + a, 0, z + b], [x + b, 0, z + b], [x + b, 0, z + a]];
  };
  const has = (row: number, col: number) => cells.some((c) => c.row === row && c.col === col);
  const loose = cells.filter((c) => !net.some((f) => f.cell!.row === c.row && f.cell!.col === c.col));
  const spaces: Piece[] =
    fold > 0
      ? []
      : Array.from({ length: high * wide }, (_, i) => ({ row: Math.floor(i / wide), col: i % wide }))
          .filter(({ row, col }) => !has(row, col))
          .map(({ row, col }) => ({ key: `space ${row} ${col}`, corners: table(row, col, 0.06), colour: "#f6fbff", back: "#f6fbff", line: "#a9c4e4", tap: { name: `put a square in row ${row + 1}, column ${col + 1}`, act: () => put(row, col, "#") } }));
  const apart: Piece[] = loose.map(({ row, col }) => ({ key: `loose ${row} ${col}`, corners: table(row, col), colour: INSIDE, back: BLUE, line: LINE, tap: { name: `take away the square in row ${row + 1}, column ${col + 1}`, act: () => put(row, col, ".") } }));
  const dress = ({ cell }: NetFace, i: number) => ({
    colour: fold === 1 && clash.has(i) ? CLASH : undefined,
    tap: { name: `take away the square in row ${cell!.row + 1}, column ${cell!.col + 1}`, act: () => (folded ? setFolded(false) : put(cell!.row, cell!.col, ".")) },
  });

  return (
    <div className="widget-choice solid-widget">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="solid-stage">
        <span className="turn-badge" aria-live="polite">
          squares: {cells.length}
        </span>
        <NetView
          net={net}
          fold={fold}
          also={[...spaces, ...apart]}
          dress={dress}
          from={{ round: 0, up: 62 }}
          frame={{ x: wide / 2 - base.col - 0.5, z: high / 2 - base.row - 0.5, radius: (Math.max(wide, high) / 2) * 1.1 }}
          label={folded ? "your net, folded up" : "your net, flat on the table"}
        />
      </div>
      <div className="solid-controls">
        {folded ? (
          <Button className="btn btn-soft" onClick={() => setFolded(false)}>
            Open it out
          </Button>
        ) : (
          <p className="solid-help">Tap a space to add a square. Tap a square to take it away.</p>
        )}
        <Button
          className="btn btn-go w-check"
          disabled={!cells.length}
          onClick={() => {
            setFolded(true);
            onAnswer(foldsInto(rows));
          }}
        >
          Check ✓
        </Button>
      </div>
    </div>
  );
});
