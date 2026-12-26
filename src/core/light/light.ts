// What children do with light: shut things in a box and look for them in the dark, make shadows with a torch, or send a
// beam round a board of mirrors. Pure data and pure functions. The lab (src/widgets/kinds/light-lab.tsx) draws it, and
// the grader marks it by what the child did and saw (`unmetGoal`).
import type { IconName } from "../content/icon-names";

interface Kind {
  icon: IconName;
  /** How much light gets through. */
  through: "none" | "some" | "nearly all";
  /** Makes its own light. */
  glows?: true;
}

export const LIGHT_THINGS = {
  torch: { icon: "flashlight", through: "none", glows: true },
  "phone screen": { icon: "mobile-phone", through: "none", glows: true },
  mirror: { icon: "mirror", through: "none" },
  "gold crown": { icon: "crown", through: "none" },
  "gold ring": { icon: "ring", through: "none" },
  "shiny spoon": { icon: "spoon", through: "none" },
  "white egg": { icon: "egg", through: "none" },
  apple: { icon: "red-apple", through: "none" },
  book: { icon: "open-book", through: "none" },
  "teddy bear": { icon: "teddy-bear", through: "none" },
  "card dragon": { icon: "dragon", through: "none" },
  "card castle": { icon: "castle", through: "none" },
  "clay brick": { icon: "brick", through: "none" },
  "tissue paper ghost": { icon: "ghost", through: "some" },
  "tissue paper fish": { icon: "tropical-fish", through: "some" },
  "clear plastic star": { icon: "star", through: "nearly all" },
  "glass cup": { icon: "tumbler-glass", through: "nearly all" },
} as const satisfies Record<string, Kind>;

export type LightThing = keyof typeof LIGHT_THINGS;
export const LIGHT_THING_NAMES = Object.keys(LIGHT_THINGS) as LightThing[];
export const glows = (t: LightThing) => !!(LIGHT_THINGS[t] as Kind).glows;
export const through = (t: LightThing): Kind["through"] => LIGHT_THINGS[t].through;

/** What the child has done. In the box: `thing`, `lid`, `torch`, `dark`. With shadows: `thing`, `cm`, `shadows`, `sizes`. With a beam: `beam`, `holes`. */
export interface LightWork {
  /** What is in the box, or in front of the torch. */
  thing?: LightThing;
  lid?: Lid;
  /** A torch shines in through the side of the box. */
  torch?: boolean;
  /** Things looked for with the lid shut and the torch off. */
  dark?: LightThing[];
  /** How far the thing is from the torch. */
  cm?: Cm;
  /** Things whose shadow has been seen. */
  shadows?: LightThing[];
  /** Distances at which the shadow has been measured. */
  sizes?: Cm[];
  /** The board, as in the spec, with the mirrors as they are now. */
  beam?: string[];
  /** The row of the hole in each card, from the left. */
  holes?: number[];
}

const add = <T>(list: readonly T[] | undefined, x: T): T[] => (list?.includes(x) ? [...list] : [...(list ?? []), x]);

// ---- the box

export const LIDS = ["open", "crack", "shut"] as const;
export type Lid = (typeof LIDS)[number];

/** What can be seen through the peephole. */
export function view(w: LightWork): "clear" | "faint" | "nothing" {
  if (!w.thing) return "nothing";
  if (w.torch || (w.lid ?? "open") === "open" || glows(w.thing)) return "clear";
  return w.lid === "crack" ? "faint" : "nothing";
}

/** Change something in the box, and look: things looked for in the dark are remembered. */
export function look(w: LightWork, change: Pick<LightWork, "thing" | "lid" | "torch">): LightWork {
  const next = { ...w, ...change };
  return next.thing && next.lid === "shut" && !next.torch ? { ...next, dark: add(next.dark, next.thing) } : next;
}

// ---- shadows: a thing 8 cm tall, between a torch and a sheet 60 cm away from it

export const CMS = [10, 20, 30, 40] as const;
export type Cm = (typeof CMS)[number];
/** How tall the shadow is, in centimetres. */
export const shadowSize = (cm: number) => (8 * 60) / cm;

/** Hold a thing up in front of the torch, or slide it along. */
export function cast(w: LightWork, change: Pick<LightWork, "thing" | "cm">): LightWork {
  const next = { ...w, ...change, cm: change.cm ?? w.cm ?? 30 };
  return next.thing ? { ...next, shadows: add(next.shadows, next.thing), sizes: add(next.sizes, next.cm) } : next;
}

// ---- a beam. The board is rows of squares:
//   > < ^ v  the torch, and where it points      / \  a mirror          |  a card, as tall as the board, with one hole
//   E  Pip's eye     G  a gem                    B  a book     R  a rock (both rough: light bounces off every way)
//   #  a black block                             .  nothing

export type Dir = 0 | 1 | 2 | 3; // right, down, left, up
export const TORCHES = ">v<^";
const STEP: Record<Dir, [number, number]> = { 0: [1, 0], 1: [0, 1], 2: [-1, 0], 3: [0, -1] };
const MIRROR: Record<string, Record<Dir, Dir>> = { "/": { 0: 3, 1: 2, 2: 1, 3: 0 }, "\\": { 0: 1, 1: 0, 2: 3, 3: 2 } };

export interface Ray {
  /** Squares from the start to the end of the ray, by column and row. */
  from: [number, number];
  to: [number, number];
  /** Bounced off something rough, so only a little of the light. */
  weak: boolean;
  /** The ray stops here: at a thing, a card, or the edge of the board. */
  end: "turns" | "stops" | "leaves";
}

export const cardColumns = (rows: readonly string[]) => [...(rows[0] ?? "")].flatMap((c, i) => (c === "|" ? [i] : []));

/** Where the light goes, and which squares it reaches ("x,y"). */
export function trace(rows: readonly string[], holes: readonly number[] = []): { rays: Ray[]; reached: Set<string> } {
  const rays: Ray[] = [];
  const reached = new Set<string>();
  const cols = cardColumns(rows);
  const y0 = rows.findIndex((r) => [...r].some((c) => TORCHES.includes(c)));
  if (y0 < 0) return { rays, reached };
  const x0 = [...rows[y0]].findIndex((c) => TORCHES.includes(c));
  const seen = new Set<string>();
  const go = (x: number, y: number, dir: Dir, weak: boolean) => {
    let from: [number, number] = [x, y];
    for (;;) {
      const [dx, dy] = STEP[dir];
      const [nx, ny] = [x + dx, y + dy];
      const c = rows[ny]?.[nx];
      if (c === undefined) return void rays.push({ from, to: [nx, ny], weak, end: "leaves" });
      [x, y] = [nx, ny];
      if (c === "." || (c === "|" && !dy && holes[cols.indexOf(x)] === y)) continue;
      reached.add(`${x},${y}`);
      if (!MIRROR[c]) {
        rays.push({ from, to: [x, y], weak, end: "stops" });
        // the light from a rough thing goes every way, but what bounces twice is too faint to see
        if ((c === "B" || c === "R") && !weak) for (const d of [0, 1, 2, 3] as const) if (d !== (dir + 2) % 4) go(x, y, d, true);
        return;
      }
      rays.push({ from, to: [x, y], weak, end: "turns" });
      const key = `${x},${y},${dir}`;
      if (seen.has(key)) return;
      seen.add(key);
      dir = MIRROR[c][dir];
      from = [x, y];
    }
  };
  go(x0, y0, TORCHES.indexOf(rows[y0][x0]) as Dir, false);
  return { rays, reached };
}

const squares = (rows: readonly string[], kinds: string) => rows.flatMap((r, y) => [...r].flatMap((c, x) => (kinds.includes(c) ? [`${x},${y}`] : [])));
/** The light gets to every eye and gem on the board. */
export function hits(w: LightWork): boolean {
  const targets = squares(w.beam ?? [], "EG");
  const { reached } = trace(w.beam ?? [], w.holes);
  return targets.length > 0 && targets.every((t) => reached.has(t));
}

const TURNS: Record<string, string> = { "/": "\\", "\\": "/", ">": "v", v: "<", "<": "^", "^": ">" };
/** Turn the mirror or the torch in a square. */
export const turnAt = (rows: readonly string[], x: number, y: number) => rows.map((r, j) => (j === y ? r.slice(0, x) + (TURNS[r[x]] ?? r[x]) + r.slice(x + 1) : r));

/** Is `b` the same board as `a`, but for what the child may turn? */
export const sameBoard = (a: readonly string[], b: readonly string[], torchTurns = false) => {
  const plain = (rows: readonly string[]) => rows.map((r) => r.replace(/\\/g, "/").replace(torchTurns ? /[<^v]/g : /$^/g, ">")).join("\n");
  return plain(a) === plain(b);
};

// ---- marking ----------------------------------------------------------------------------------------------

/**
 * One thing the child must have done. `key` names the reaction to give while it isn't.
 * - `thing`, `lid`, `torch`, `cm`: how things are now.
 * - `dark`: each of these has been looked for in the dark. `shadows`, `sizes`: each has been seen, or measured.
 * - `hits`: the light reaches every eye and gem.
 */
export interface LightGoal extends Omit<LightWork, "beam" | "holes"> {
  hits?: boolean;
  key?: string;
}

export function meets(w: LightWork, g: LightGoal): boolean {
  if (g.thing && w.thing !== g.thing) return false;
  if (g.lid && (w.lid ?? "open") !== g.lid) return false;
  if (g.torch !== undefined && !!w.torch !== g.torch) return false;
  if (g.cm && w.cm !== g.cm) return false;
  if (g.dark?.some((t) => !w.dark?.includes(t)) || g.shadows?.some((t) => !w.shadows?.includes(t)) || g.sizes?.some((t) => !w.sizes?.includes(t))) return false;
  return g.hits === undefined || hits(w) === g.hits;
}

export const unmetGoal = (w: LightWork, goals: readonly LightGoal[]): LightGoal | undefined => goals.find((g) => !meets(w, g));

const FIELDS = new Set(["thing", "lid", "torch", "dark", "cm", "shadows", "sizes", "beam", "holes"]);
export const isLightWork = (v: unknown): v is LightWork =>
  typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => FIELDS.has(k));

// ---- the spec's side ---------------------------------------------------------------------------------------

export interface LightLab {
  /** Things to put in a box with a peephole. */
  box?: LightThing[];
  /** With the box: a torch can be shone in. */
  torch?: boolean;
  /** Things to hold up between a torch and a sheet. */
  shadow?: LightThing[];
  /** With shadows: a ruler, and a table of the measurements. */
  measure?: boolean;
  /** With shadows: draw the edges of the light. */
  rays?: boolean;
  /** A board for a beam of light. */
  beam?: string[];
  /** With a beam: the row of the hole in each card. */
  holes?: number[];
  /** With a beam: the torch can be turned. */
  turn?: boolean;
  start?: LightWork;
}

/** How the lab is before the child does anything. */
export function startOf(l: LightLab): LightWork {
  if (l.box) return look({ thing: l.box[0], lid: "open", ...l.start }, {});
  if (l.shadow) return cast(l.start ?? {}, {});
  return { beam: l.beam, ...(l.holes && { holes: l.holes }), ...l.start };
}

/** What is wrong with a board. */
export function boardProblems(rows: readonly string[], holes: readonly number[] = []): string[] {
  const out: string[] = [];
  if (rows.some((r) => r.length !== rows[0].length)) out.push("every row of the board must be as long as the first");
  if (squares(rows, TORCHES).length !== 1) out.push("the board needs one torch");
  if (!squares(rows, "EG").length) out.push("the board needs an eye or a gem for the light to reach");
  const cols = cardColumns(rows);
  if (rows.some((r) => [...r].some((c, x) => (c === "|") !== cols.includes(x)))) out.push("a card must fill its whole column");
  if (cols.length !== holes.length || holes.some((h) => h >= rows.length)) out.push(`the board has ${cols.length} cards, so give ${cols.length} holes, each a row of the board`);
  return out;
}
