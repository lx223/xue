// What children do with magnets: sweep one over a table of things, or bring it up to another bar on a track.
// Pure data and pure functions. The lab (src/widgets/kinds/magnet-lab.tsx) draws it, and the grader marks it by what the
// child did and saw (`unmetGoal`).
import { isMagnetic, type Thing } from "../things";

export const BARS = ["NS", "SN"] as const;
/** A bar magnet, by its poles from left to right. */
export type Bar = (typeof BARS)[number];
export const OTHERS = [...BARS, "steel"] as const;
/** The bar at the far end of the track: a magnet, or plain steel. */
export type Other = (typeof OTHERS)[number];
export type Pole = "N" | "S";
export type Seen = `${Pole} ${"attract" | "repel"}`;

/** What the child has done. On a table: `tried` and `stuck`. On a track: the rest. */
export interface MagnetWork {
  /** Things the magnet has been near. */
  tried?: Thing[];
  /** Things on the magnet now. */
  stuck?: Thing[];
  /** The child's magnet, on the left, and the other bar. */
  mine?: Bar;
  other?: Other;
  touching?: boolean;
  /** Which end of the child's magnet was brought up to the bar, and what happened. */
  seen?: Seen[];
}

const add = <T>(list: readonly T[] | undefined, x: T): T[] => (list?.includes(x) ? [...list] : [...(list ?? []), x]);

// ---- on a table

/** The magnet comes near a thing: it sticks if it is magnetic. */
export const near = (w: MagnetWork, t: Thing): MagnetWork => ({ ...w, tried: add(w.tried, t), stuck: isMagnetic(t) ? add(w.stuck, t) : (w.stuck ?? []) });
export const putBack = (w: MagnetWork): MagnetWork => ({ ...w, stuck: [] });

// ---- on a track

export const turned = (b: Bar): Bar => (b === "NS" ? "SN" : "NS");
export const turnedOther = (b: Other): Other => (b === "steel" ? b : turned(b));
/** The end of the child's magnet that points at the other bar. */
export const facing = (mine: Bar) => mine[1] as Pole;

export const reaction = (mine: Bar, other: Other): "attract" | "repel" => (other !== "steel" && facing(mine) === other[0] ? "repel" : "attract");

/** The child pushes the two together. */
export function pushTogether(w: MagnetWork): MagnetWork {
  if (!w.mine || !w.other) return w;
  const what = reaction(w.mine, w.other);
  return { ...w, touching: what === "attract", seen: add(w.seen, `${facing(w.mine)} ${what}` as Seen) };
}

// ---- marking ----------------------------------------------------------------------------------------------

/**
 * One thing the child must have done. `key` names the reaction to give while it isn't.
 * - `tried`: the magnet has been near each of these. `stuck`: each of these is on it.
 * - `saw`: the two bars did this; with `end`, when this end of the child's magnet was brought up. `bothEnds`: each end of the child's magnet has been brought up to the bar.
 * - `touching`: the two bars are together now, or apart.
 */
export interface MagnetGoal {
  tried?: Thing[];
  stuck?: Thing[];
  saw?: "attract" | "repel";
  end?: Pole;
  bothEnds?: true;
  touching?: boolean;
  key?: string;
}

export function meets(w: MagnetWork, g: MagnetGoal): boolean {
  if (g.tried?.some((t) => !w.tried?.includes(t))) return false;
  if (g.stuck?.some((t) => !w.stuck?.includes(t))) return false;
  if (g.saw && !w.seen?.some((s) => s.endsWith(g.saw!) && (!g.end || s.startsWith(g.end)))) return false;
  if (g.bothEnds && new Set(w.seen?.map((s) => s[0])).size < 2) return false;
  return g.touching === undefined || !!w.touching === g.touching;
}

export const unmetGoal = (w: MagnetWork, goals: readonly MagnetGoal[]): MagnetGoal | undefined => goals.find((g) => !meets(w, g));

const FIELDS = new Set(["tried", "stuck", "mine", "other", "touching", "seen"]);
export const isMagnetWork = (v: unknown): v is MagnetWork =>
  typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => FIELDS.has(k));
