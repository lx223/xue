import { ICON_NAMES } from "../content/icon-names";
import { s } from "../schema";
import { MOST_STAMPS } from "./files";

const icons = (min: number) => s.arr(s.str(ICON_NAMES), min, MOST_STAMPS);
export const FILE_NAMES = s.arr(s.text(), 1, 6);
export const STAMPS = s.arr(s.str(ICON_NAMES), 2, 6);
export const DESK_WORK_SCHEMA = s.obj({
  files: s.arr(s.obj({ id: s.text(), name: s.text(), picture: icons(1), folder: s.opt(s.text()) }), 0, 8),
  open: s.opt(s.text()),
  opened: s.opt(s.arr(s.text())),
  page: s.opt(icons(0)),
  lost: s.opt(s.bool()),
});
const byId = s.opt(s.record(s.text()));
export const DESK_GOALS_SCHEMA = s.arr(
  s.obj({
    open: s.opt(s.text()),
    opened: s.opt(s.arr(s.text(), 1)),
    named: byId,
    filed: byId,
    saved: s.opt(s.bool()),
    closed: s.opt(s.bool()),
    lost: s.opt(s.bool()),
    key: s.opt(s.text()),
  }),
  1,
  6,
);
