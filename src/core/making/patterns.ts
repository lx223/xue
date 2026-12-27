// The pattern maker. Either lay tiles until the row repeats, or choose how many tiles go in a stamp, press it along the row, and
// see if it fits every time: then the stamp is the part that repeats.
import { s } from "../schema";

export const TILES = ["circle", "square", "triangle", "star", "heart", "moon", "red", "blue", "yellow", "green", "clap", "stamp", "jump"] as const;
export type Tile = (typeof TILES)[number];
export interface PatternProps {
  by: "lay" | "stamp";
  /** The row. `null` is a gap to fill. */
  row: (Tile | null)[];
  /** `lay`: the tiles to choose from. */
  tray?: Tile[];
  /** What the row is part of. */
  on: "scarf" | "carpet" | "wall" | "flags" | "dance";
  /** Number the places. */
  numbers?: boolean;
}
export interface PatternWork {
  /** What fills the gaps, from the left. */
  laid: Tile[];
  /** `stamp`: how many tiles were in each stamp that was tried. */
  did?: number[];
}
export interface PatternGoal {
  /** The row is full, and it repeats; or it repeats every so many tiles. */
  repeats?: true | number;
  /** The last stamp is the smallest one that fits. */
  fits?: true;
  key?: string;
}
export const gapsOf = (row: PatternProps["row"]) => row.filter((t) => !t).length;
export function rowNow({ row }: PatternProps, laid: Tile[]): (Tile | null)[] {
  let next = 0;
  return row.map((t) => t ?? laid[next++] ?? null);
}
/** The places where a stamp made of the first `size` tiles doesn't fit the row. */
export const misfits = (row: (Tile | null)[], size: number) => row.flatMap((t, i) => (t === row[i % size] ? [] : [i]));
/** How many tiles are in the part that repeats. It has to be seen twice. */
export function unitOf(row: (Tile | null)[]): number | undefined {
  if (row.includes(null)) return undefined;
  for (let size = 1; size * 2 <= row.length; size++) if (!misfits(row, size).length) return size;
  return undefined;
}
export const LARGEST = 5;
export const namesOf = (tiles: (Tile | null)[]) => tiles.map((t) => t ?? "gap").join(", ");
export function patternNow(spec: PatternProps, work: PatternWork): { row: (Tile | null)[]; unit?: number; ok?: boolean; note: string } {
  const row = rowNow(spec, work.laid);
  const unit = unitOf(row);
  if (spec.by === "stamp") {
    const size = work.did?.at(-1);
    if (!size) return { row, unit, note: "" };
    const wrong = misfits(row, size)[0];
    if (wrong !== undefined) return { row, unit, ok: false, note: `It doesn't fit! The stamp says ${row[wrong % size]}, but there's a ${row[wrong]}.` };
    return size === unit ? { row, unit, ok: true, note: `It fits every time! ${sentence(namesOf(row.slice(0, size)))} repeats.` } : { row, unit, ok: false, note: "It fits! But a smaller stamp can do it too." };
  }
  if (row.includes(null)) return { row, note: "" };
  return unit && new Set(row).size > 1 ? { row, unit, ok: true, note: `${sentence(namesOf(row.slice(0, unit)))}. Again and again!` } : { row, unit, ok: false, note: "Say it out loud. It doesn't repeat yet!" };
}
const sentence = (t: string) => t[0].toUpperCase() + t.slice(1);
export function patternIs(work: PatternWork, g: PatternGoal, spec: PatternProps): boolean {
  const row = rowNow(spec, work.laid);
  const unit = unitOf(row);
  if (g.repeats && (!unit || new Set(row).size < 2 || (g.repeats !== true && unit !== g.repeats))) return false;
  return !g.fits || (!!unit && work.did?.at(-1) === unit);
}
/** Every way to fill the gaps so that the row repeats, up to two of them: with two, the child can't tell which is meant. */
function waysToFill(spec: PatternProps): number {
  const gaps = gapsOf(spec.row);
  const tray = spec.tray ?? [];
  let ways = 0;
  for (let n = 0; n < tray.length ** gaps && ways < 2; n++) {
    const laid = Array.from({ length: gaps }, (_, i) => tray[Math.floor(n / tray.length ** i) % tray.length]);
    if (patternIs({ laid }, { repeats: true }, spec)) ways++;
  }
  return ways;
}
export function patternProblems(spec: PatternProps & { start: PatternWork; goals: PatternGoal[] }, answer: PatternWork): string[] {
  const out: string[] = [];
  const { by, row, tray, goals } = spec;
  const gaps = gapsOf(row);
  if (by === "stamp") {
    if (gaps || tray) out.push("a row to stamp has no gaps and no tray");
    if (!unitOf(row)) out.push("the row doesn't repeat, so no stamp fits");
    if (goals.some((g) => g.repeats)) out.push("`repeats` is for laying tiles");
    return out;
  }
  if (!tray || !gaps) out.push("laying tiles needs a `tray`, and gaps in the row");
  if (goals.some((g) => g.fits)) out.push("`fits` is for stamping");
  if (new Set(tray).size < (tray?.length ?? 0)) out.push("a tile is in the tray twice");
  for (const work of [spec.start, answer]) {
    if (work.laid.length > gaps) out.push("there are more tiles than gaps");
    for (const t of work.laid) if (!tray?.includes(t)) out.push(`there is no ${t} in the tray`);
  }
  const given = row.filter(Boolean).length;
  if (given && gaps <= 6 && !goals.some((g) => typeof g.repeats === "number") && waysToFill(spec) > 1) out.push("the gaps can be filled in more than one way");
  return out;
}
const TILE = s.str(TILES);
export const PATTERN_WORK = s.obj({ laid: s.arr(TILE, 0, 12), did: s.opt(s.arr(s.int(1, LARGEST), 0, 30)) });
export const PATTERN_GOAL = s.obj({ repeats: s.opt(s.union(s.lit(true), s.int(2, LARGEST))), fits: s.opt(s.lit(true)), key: s.opt(s.text()) });
export const PATTERN_PROPS = {
  by: s.str(["lay", "stamp"]),
  row: s.arr(s.union(TILE, s.nul()), 4, 12),
  tray: s.opt(s.arr(TILE, 2, 5)),
  on: s.str(["scarf", "carpet", "wall", "flags", "dance"]),
  numbers: s.opt(s.bool()),
};
