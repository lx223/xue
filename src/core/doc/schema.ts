// Runtime schemas for pages and the goals they are marked by, used when packs load.
import { ICON_NAMES } from "../content/icon-names";
import { s } from "../schema";
import { INKS, SIZES } from "./doc";

const LOOK = { bold: s.opt(s.bool()), italic: s.opt(s.bool()), underline: s.opt(s.bool()), size: s.opt(s.str(SIZES)), colour: s.opt(s.str(INKS)) };
const word = s.obj({ t: s.text(), ...LOOK });
const picture = s.str(ICON_NAMES);

export const DOC_SCHEMA = s.arr(s.union(s.text(), word, s.obj({ words: s.arr(s.union(s.text(), word), 1) }), s.obj({ picture })), 1, 12);

export const GOALS_SCHEMA = s.arr(
  s.obj({
    words: s.opt(s.text()),
    look: s.opt(s.obj(LOOK)),
    only: s.opt(s.bool()),
    picture: s.opt(s.union(s.lit(true), picture)),
    top: s.opt(s.text()),
    wrote: s.opt(s.int(1, 20)),
    colours: s.opt(s.int(1, 7)),
    readable: s.opt(s.bool()),
    key: s.opt(s.text()),
  }),
  0,
  6,
);

/** What the editor can offer. Undo is always there. */
export const DOC_TOOLS = ["bold", "italic", "underline", "size", "colour", "plain", "type", "picture", "move", "delete"] as const;
export type DocTool = (typeof DOC_TOOLS)[number];
