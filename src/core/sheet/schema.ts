import { s } from "../schema";
import { placeOf } from "./sheet";

export const CELL_NAME = s.custom("a cell, such as B2", (v, path) => (typeof v === "string" && placeOf(v) ? [] : [`${path}: must be a cell, such as B2`]));
export const CELLS_SCHEMA = s.arr(s.arr(s.str(), 1, 5), 1, 8);
export const SHEET_WORK_SCHEMA = s.obj({ cells: CELLS_SCHEMA });
export const SHEET_GOALS_SCHEMA = s.arr(
  s.obj({
    cell: s.opt(CELL_NAME),
    shows: s.opt(s.union(s.num(), s.text())),
    atLeast: s.opt(s.num()),
    formula: s.opt(s.bool()),
    when: s.opt(s.record(s.str())),
    kept: s.opt(s.arr(CELL_NAME, 1)),
    key: s.opt(s.text()),
  }),
  1,
  6,
);
