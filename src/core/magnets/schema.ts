import { s } from "../schema";
import { THING_NAMES } from "../things";
import { BARS, OTHERS } from "./magnets";

const things = s.opt(s.arr(s.str(THING_NAMES), 0, 8));
const WHAT = ["attract", "repel"] as const;

export const TABLE_SCHEMA = s.arr(s.str(THING_NAMES), 1, 8);
export const OTHER_SCHEMA = s.str(OTHERS);

export const MAGNET_WORK_SCHEMA = s.obj({
  tried: things,
  stuck: things,
  mine: s.opt(s.str(BARS)),
  other: s.opt(OTHER_SCHEMA),
  touching: s.opt(s.bool()),
  seen: s.opt(s.arr(s.str(["N", "S"].flatMap((p) => WHAT.map((w) => `${p} ${w}`))))),
});

export const MAGNET_GOALS_SCHEMA = s.arr(
  s.obj({ tried: things, stuck: things, saw: s.opt(s.str(WHAT)), end: s.opt(s.str(["N", "S"])), bothEnds: s.opt(s.lit(true)), touching: s.opt(s.bool()), key: s.opt(s.text()) }),
  1,
  6,
);
