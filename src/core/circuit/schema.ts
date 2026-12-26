import { s } from "../schema";
import { THING_NAMES } from "../things";
import { COUNTED, PIECES, TRAY } from "./circuit";

const thing = s.str(THING_NAMES);
/** Places round the loop: enough for a cell, a bulb and wires, and few enough to tap on a phone. */
export const LOOP_SIZES = [4, 8] as const;

export const CIRCUIT_SCHEMA = s.obj({ loop: s.arr(s.union(s.str(PIECES), thing), ...LOOP_SIZES), tested: s.opt(s.arr(thing)) });

const howMany = s.opt(s.int(0, 8));
export const CIRCUIT_GOALS_SCHEMA = s.arr(
  s.obj({
    works: s.opt(s.bool()),
    parts: s.opt(s.obj(Object.fromEntries(COUNTED.map((p) => [p, howMany])))),
    holds: s.opt(s.arr(thing, 1)),
    tested: s.opt(s.arr(thing, 1)),
    push: s.opt(s.str(["more", "less"])),
    key: s.opt(s.text()),
  }),
  1,
  6,
);

export const TRAY_SCHEMA = s.arr(s.str(TRAY), 0, 10);
