// Taking a photo and making it better. What is wrong with a photo can be seen (it is blurred, dark, sideways, or has a
// thumb in it), and each tool does to the picture what it does in a real photo app.
import type { IconName } from "../content/icon-names";
import { ICON_NAMES } from "../content/icon-names";
import { s } from "../schema";

export const SIDES = ["top", "right", "bottom", "left"] as const;
export type Side = (typeof SIDES)[number];
export const CORNERS = ["top left", "top right", "bottom right", "bottom left"] as const;
export type Corner = (typeof CORNERS)[number];

/** What the photo is of. */
export interface Scene {
  subject: IconName;
  /** Something in the corner that shouldn't be there: a picture, or a "thumb". */
  spoiler?: { what: IconName | "thumb"; at: Corner };
}

export interface PhotoWork {
  /** The photo has been taken. Until then the child looks through the camera. */
  taken?: boolean;
  still?: boolean;
  close?: boolean;
  /** -2 (very dark) to 2 (very bright). 0 is right. */
  light?: number;
  /** Quarter turns clockwise from the right way up. */
  turn?: number;
  /** Made smaller, with everything still in it. */
  small?: boolean;
  /** How many strips are cut off the top, right, bottom and left of the photo (each an eighth of it). */
  cut?: number[];
}

export const CAMERA_TOOLS = ["still", "close", "lamp", "shutter"] as const;
export const EDIT_TOOLS = ["turn", "light", "crop", "smaller"] as const;
export const PHOTO_TOOLS = [...CAMERA_TOOLS, ...EDIT_TOOLS] as const;
export type PhotoTool = (typeof PHOTO_TOOLS)[number];

export const MOST_CUTS = 3;
const NO_CUTS = [0, 0, 0, 0];
export const cutsOf = (w: PhotoWork): number[] => w.cut ?? NO_CUTS;

export const turnPhoto = (w: PhotoWork): PhotoWork => ({ ...w, turn: ((w.turn ?? 0) + 1) % 4 });
export const lighten = (w: PhotoWork, by: number): PhotoWork => ({ ...w, light: Math.max(-2, Math.min(2, (w.light ?? 0) + by)) });
/** Which edge of the photo itself is on this side now. */
export const edgeAt = (w: PhotoWork, side: Side): number => (SIDES.indexOf(side) - (w.turn ?? 0) + 4) % 4;
/** Cut a strip off the side the child sees. */
export function cutSide(w: PhotoWork, side: Side): PhotoWork {
  const edge = edgeAt(w, side);
  return { ...w, cut: cutsOf(w).map((n, i) => (i === edge ? Math.min(MOST_CUTS, n + 1) : n)) };
}

/** The spoiler is in the outer quarter of a corner, so two strips off either side of it take it out. */
export function spoilerGone(w: PhotoWork, { spoiler }: Scene): boolean {
  if (!spoiler) return true;
  const cut = cutsOf(w);
  const at = CORNERS.indexOf(spoiler.at);
  const sides = [at < 2 ? 0 : 2, at === 1 || at === 2 ? 1 : 3];
  return sides.some((x) => cut[x] >= 2);
}
/** Three strips off one side go into what the photo is of. */
export const subjectWhole = (w: PhotoWork) => cutsOf(w).every((n) => n < MOST_CUTS);

/** One thing the photo must be. `clean`: the spoiler is cut out. `whole`: what it's of isn't cut. */
export interface PhotoGoal {
  taken?: boolean;
  still?: boolean;
  close?: boolean;
  light?: number;
  turn?: number;
  small?: boolean;
  clean?: boolean;
  whole?: boolean;
  key?: string;
}

const flag = s.opt(s.bool());
const LOOK = { taken: flag, still: flag, close: flag, light: s.opt(s.int(-2, 2)), turn: s.opt(s.int(0, 3)), small: flag };
export const PHOTO_WORK = s.obj({ ...LOOK, cut: s.opt(s.arr(s.int(0, MOST_CUTS), 4, 4)) });
export const PHOTO_GOAL = s.obj({ ...LOOK, clean: flag, whole: flag, key: s.opt(s.text()) });
export const SCENE = { subject: s.str(ICON_NAMES), spoiler: s.opt(s.obj({ what: s.str(["thumb", ...ICON_NAMES]), at: s.str(CORNERS) })) };

export function photoIs(w: PhotoWork, g: PhotoGoal, scene: Scene): boolean {
  for (const k of ["taken", "still", "close", "small"] as const) if (g[k] !== undefined && !!w[k] !== g[k]) return false;
  if (g.light !== undefined && (w.light ?? 0) !== g.light) return false;
  if (g.turn !== undefined && (w.turn ?? 0) !== g.turn) return false;
  if (g.clean !== undefined && spoilerGone(w, scene) !== g.clean) return false;
  return g.whole === undefined || subjectWhole(w) === g.whole;
}
