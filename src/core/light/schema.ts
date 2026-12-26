import { s } from "../schema";
import { CMS, LIDS, LIGHT_THING_NAMES } from "./light";

const thing = s.str(LIGHT_THING_NAMES);
const cm = s.custom(CMS.join(" | "), (v, path) => (CMS.some((c) => c === v) ? [] : [`${path}: must be ${CMS.join(", ")}`]));
const board = s.custom("rows of squares", (v, path) =>
  Array.isArray(v) && v.length >= 1 && v.length <= 6 && v.every((r) => typeof r === "string" && /^[><^v/\\|EGBR#.]{3,8}$/.test(r)) ? [] : [`${path}: 1 to 6 rows of 3 to 8 squares, drawn with > < ^ v / \\ | E G B R # .`],
);
const holes = s.arr(s.int(0, 5), 1, 4);

const state = {
  thing: s.opt(thing),
  lid: s.opt(s.str(LIDS)),
  torch: s.opt(s.bool()),
  dark: s.opt(s.arr(thing, 0, 8)),
  cm: s.opt(cm),
  shadows: s.opt(s.arr(thing, 0, 8)),
  sizes: s.opt(s.arr(cm, 0, 4)),
};
export const LIGHT_WORK_SCHEMA = s.obj({ ...state, beam: s.opt(board), holes: s.opt(holes) });
export const LIGHT_GOALS_SCHEMA = s.arr(s.obj({ ...state, hits: s.opt(s.bool()), key: s.opt(s.text()) }), 1, 6);
/** The fields of the spec that say which lab it is. */
export const LAB_SCHEMA = {
  box: s.opt(s.arr(thing, 1, 6)),
  torch: s.opt(s.bool()),
  shadow: s.opt(s.arr(thing, 1, 4)),
  measure: s.opt(s.bool()),
  rays: s.opt(s.bool()),
  beam: s.opt(board),
  holes: s.opt(holes),
  turn: s.opt(s.bool()),
  start: s.opt(LIGHT_WORK_SCHEMA),
};
