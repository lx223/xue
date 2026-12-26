import { s } from "../schema";
import { OPS } from "./database";

const value = s.union(s.num(), s.text());
const names = s.arr(s.text(), 1, 12);
export const TABLE_SCHEMA = { fields: s.arr(s.text(), 2, 5), records: s.arr(s.arr(value, 2, 5), 2, 12) };
export const DATA_WORK_SCHEMA = s.obj({
  sort: s.opt(s.obj({ field: s.text(), down: s.opt(s.bool()) })),
  filters: s.opt(s.arr(s.obj({ field: s.text(), op: s.str(OPS), value }), 0, 3)),
  added: s.opt(s.arr(s.arr(value, 2, 5), 0, 3)),
  record: s.opt(s.text()),
  field: s.opt(s.text()),
});
export const DATA_GOALS_SCHEMA = s.arr(
  s.obj({
    shows: s.opt(names),
    top: s.opt(names),
    sorted: s.opt(s.text()),
    filters: s.opt(s.int(0, 3)),
    record: s.opt(s.text()),
    field: s.opt(s.text()),
    added: s.opt(s.record(value)),
    key: s.opt(s.text()),
  }),
  1,
  6,
);
/** What the child can do with the table. */
export const DATA_TOOLS = ["sort", "filter", "add", "point"] as const;
export type DataTool = (typeof DATA_TOOLS)[number];
