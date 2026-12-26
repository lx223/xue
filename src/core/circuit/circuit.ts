// A series circuit a child builds: one loop of places, each holding a part, a plain wire, a thing being tested, or nothing.
// Pure data and pure functions. The kit (src/widgets/kinds/circuit-build.tsx) draws it, and the grader marks it by what it
// has and does (`unmetGoal`), so any order round the loop is right.
import type { IconName } from "../content/icon-names";

export const PIECES = ["wire", "gap", "cell", "cell-back", "bulb", "buzzer", "motor", "switch-open", "switch-closed"] as const;
export type Piece = (typeof PIECES)[number];

/** Things to try in the loop. `flow`: how well electricity gets through. */
export const THINGS = {
  "steel spoon": { icon: "spoon", flow: "good" },
  "steel key": { icon: "key", flow: "good" },
  "copper coin": { icon: "coin", flow: "good" },
  "gold ring": { icon: "ring", flow: "good" },
  "steel paper clip": { icon: "paperclip", flow: "good" },
  "steel bolt": { icon: "nut-and-bolt", flow: "good" },
  "pencil lead": { icon: "pencil", flow: "poor" },
  "plastic spoon": { icon: "spoon", flow: "none" },
  "shiny plastic spoon": { icon: "spoon", flow: "none" }, // looks just like the steel one
  "plastic ruler": { icon: "straight-ruler", flow: "none" },
  "wooden log": { icon: "wood", flow: "none" },
  "glass cup": { icon: "tumbler-glass", flow: "none" },
  "rubber glove": { icon: "gloves", flow: "none" },
  "rubber balloon": { icon: "balloon", flow: "none" },
  "wax crayon": { icon: "crayon", flow: "none" },
  "wool scarf": { icon: "scarf", flow: "none" },
  "clay brick": { icon: "brick", flow: "none" },
} as const satisfies Record<string, { icon: IconName; flow: "good" | "poor" | "none" }>;
export type Thing = keyof typeof THINGS;
export const THING_NAMES = Object.keys(THINGS) as Thing[];

export type Slot = Piece | Thing;
export const isThing = (x: string): x is Thing => x in THINGS;

export interface Circuit {
  loop: Slot[];
  /** Things tried in a circuit that worked but for them, so the bulb gave a fair answer. */
  tested?: Thing[];
}

/** What the tray offers. A switch goes in open. */
export const TRAY = ["wire", "gap", "cell", "bulb", "buzzer", "motor", "switch", ...THING_NAMES] as const;
export type TrayPiece = (typeof TRAY)[number];
export const slotFor = (p: TrayPiece): Slot => (p === "switch" ? "switch-open" : p);

const LOADS: readonly Slot[] = ["bulb", "buzzer", "motor"];
export const isLoad = (x: Slot) => LOADS.includes(x);

/** What the electricity does. `share`: how many cells' worth of push each bulb, buzzer or motor gets; 0 when nothing flows. */
export interface Flow {
  complete: boolean;
  share: number;
  /** A cell joined to itself with nothing to use the push. */
  hot: boolean;
}

const blocks = (x: Slot) => x === "gap" || x === "switch-open" || (isThing(x) && THINGS[x].flow === "none");
const count = (loop: readonly Slot[], ...of: Slot[]) => loop.filter((x) => of.includes(x)).length;

export function flowIn(loop: readonly Slot[]): Flow {
  const complete = !loop.some(blocks);
  const push = complete ? Math.abs(count(loop, "cell") - count(loop, "cell-back")) : 0; // cells face to face cancel out
  const loads = loop.filter(isLoad).length;
  const poor = loop.filter((x) => isThing(x) && THINGS[x].flow === "poor").length;
  return { complete, share: loads ? push / (loads + poor * 1.5) : 0, hot: push > 0 && !loads && !poor };
}

/** The circuit after a change, with a thing written down as tested if the rest of the loop gave it a fair try. */
export function withLoop(c: Circuit, loop: Slot[]): Circuit {
  const things = loop.filter(isThing);
  const fair = things.length === 1 && flowIn(loop.map((x) => (isThing(x) ? "wire" : x))).share > 0;
  const tested = c.tested ?? [];
  return { loop, tested: fair && !tested.includes(things[0]) ? [...tested, things[0]] : tested };
}

export const place = (c: Circuit, at: number, piece: Slot): Circuit => withLoop(c, c.loop.map((x, i) => (i === at ? piece : x)));

const TURNED: Partial<Record<Slot, Slot>> = { "switch-open": "switch-closed", "switch-closed": "switch-open", cell: "cell-back", "cell-back": "cell" };
/** Press a switch, or turn a cell round. */
export const flip = (c: Circuit, at: number): Circuit => place(c, at, TURNED[c.loop[at]] ?? c.loop[at]);

// ---- marking ----------------------------------------------------------------------------------------------

export const COUNTED = ["cell", "bulb", "buzzer", "motor", "switch", "wire", "gap"] as const;
type Counted = (typeof COUNTED)[number];

/**
 * One thing the circuit must have or do. `key` names the reaction to give while it is missing.
 * - `works`: its bulbs, buzzers and motors are on; `false`: it has some, and they are off.
 * - `parts`: exactly this many of each part named.
 * - `holds`: one of these things is in the loop.
 * - `tested`: each of these has been given a fair try.
 * - `push`: each bulb, buzzer or motor gets more or less than in the circuit at the start.
 */
export interface CircuitGoal {
  works?: boolean;
  parts?: Partial<Record<Counted, number>>;
  holds?: Thing[];
  tested?: Thing[];
  push?: "more" | "less";
  key?: string;
}

const countPart = (loop: readonly Slot[], part: Counted) =>
  part === "switch" ? count(loop, "switch-open", "switch-closed") : part === "cell" ? count(loop, "cell", "cell-back") : count(loop, part);

export function meets(c: Circuit, goal: CircuitGoal, start: Circuit): boolean {
  const { share } = flowIn(c.loop);
  if (goal.works !== undefined && !(c.loop.some(isLoad) && share > 0 === goal.works)) return false;
  if (goal.parts && Object.entries(goal.parts).some(([part, n]) => countPart(c.loop, part as Counted) !== n)) return false;
  if (goal.holds && !goal.holds.some((t) => c.loop.includes(t))) return false;
  if (goal.tested?.some((t) => !c.tested?.includes(t))) return false;
  const before = flowIn(start.loop).share;
  return goal.push === undefined || (goal.push === "more" ? share > before : share < before);
}

/** The first goal not met yet, or undefined when all are. */
export const unmetGoal = (c: Circuit, goals: readonly CircuitGoal[], start: Circuit): CircuitGoal | undefined => goals.find((g) => !meets(c, g, start));

export const isCircuit = (v: unknown): v is Circuit =>
  typeof v === "object" && v !== null && Array.isArray((v as Circuit).loop) && (v as Circuit).loop.every((x) => typeof x === "string" && ((PIECES as readonly string[]).includes(x) || isThing(x)));

// for one, and for several
const OFF = { bulb: ["is off", "are off"], buzzer: ["is quiet", "are quiet"], motor: ["is still", "are still"] };
const FAINT = { bulb: ["glows a little", "glow a little"], buzzer: ["buzzes quietly", "buzz quietly"], motor: ["turns slowly", "turn slowly"] };
const ON = { bulb: ["is lit", "are lit"], buzzer: ["buzzes", "buzz"], motor: ["turns", "turn"] };
const STRONG = { bulb: ["is bright", "are bright"], buzzer: ["buzzes loudly", "buzz loudly"], motor: ["spins fast", "spin fast"] };

/** What anyone looking at the circuit would see, in words. */
export function whatHappens(loop: readonly Slot[]): string {
  const { share, hot } = flowIn(loop);
  if (hot) return "Careful! With nothing to light, the wire gets hot.";
  const seen = share <= 0 ? OFF : share < 0.75 ? FAINT : share < 1.5 ? ON : STRONG;
  return (["bulb", "buzzer", "motor"] as const)
    .flatMap((k) => {
      const n = count(loop, k);
      return n ? `The ${k}${n > 1 ? "s" : ""} ${seen[k][n > 1 ? 1 : 0]}.` : [];
    })
    .join(" ");
}
