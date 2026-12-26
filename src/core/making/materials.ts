// A bench for trying things out on materials: heat and cool them, stir them into water, separate them, and see whether they come back.
// The work is what the child did, in order. What is in the dish is worked out from that, with the real melting and boiling points.
import { s } from "../schema";

export type Form = "solid" | "liquid" | "gas" | "dissolved";
interface Stuff {
  name: string;
  /** Its other names, where it has them. */
  solid?: string;
  gas?: string;
  /** How it is drawn. A `block` melts into a liquid; `grains` are fine enough to go through a sieve, `bits` aren't. */
  look: "block" | "grains" | "bits" | "liquid" | "egg" | "gas";
  colour: string;
  melts?: number;
  boils?: number;
  dissolves?: boolean;
  magnetic?: boolean;
  /** Above this temperature it turns into something new. */
  cooks?: { at: number; to: string; says: string };
  /** What is left when it burns. */
  burns?: string;
  many?: boolean;
}
export const STUFF: Record<string, Stuff> = {
  water: { name: "water", solid: "ice", gas: "water vapour", look: "block", colour: "#7dd3fc", melts: 0, boils: 100 },
  chocolate: { name: "chocolate", look: "block", colour: "#6b3a1e", melts: 34 },
  butter: { name: "butter", look: "block", colour: "#fde047", melts: 35 },
  wax: { name: "wax", look: "block", colour: "#f9a8d4", melts: 60 },
  salt: { name: "salt", look: "grains", colour: "#f8fafc", dissolves: true },
  sugar: { name: "sugar", look: "grains", colour: "#fdf2e9", dissolves: true },
  sand: { name: "sand", look: "grains", colour: "#d9a55b" },
  chalk: { name: "chalk powder", look: "grains", colour: "#e2e8f0" },
  flour: { name: "flour", look: "grains", colour: "#f5ead2" },
  filings: { name: "iron filings", look: "grains", colour: "#475569", magnetic: true, many: true },
  gravel: { name: "gravel", look: "bits", colour: "#94a3b8" },
  peas: { name: "dried peas", look: "bits", colour: "#84cc16", many: true },
  rice: { name: "rice", look: "bits", colour: "#fef3c7" },
  clips: { name: "paper clips", look: "bits", colour: "#64748b", magnetic: true, many: true },
  egg: { name: "raw egg", look: "egg", colour: "#e0f2fe", cooks: { at: 70, to: "cooked-egg", says: "The runny egg turns white and firm." } },
  "cooked-egg": { name: "cooked egg", look: "egg", colour: "#ffffff" },
  wood: { name: "wood", look: "block", colour: "#a16207", burns: "ash" },
  paper: { name: "paper", look: "block", colour: "#e5e7eb", burns: "ash" },
  ash: { name: "ash", look: "grains", colour: "#6b7280" },
  vinegar: { name: "vinegar", look: "liquid", colour: "#fef3c7" },
  bicarbonate: { name: "bicarbonate of soda", look: "grains", colour: "#ffffff", dissolves: true },
  "new-liquid": { name: "a new, salty liquid", look: "liquid", colour: "#e0e7ff" },
  "carbon-dioxide": { name: "carbon dioxide", look: "gas", colour: "#cbd5e1" },
  smoke: { name: "smoke and gases", look: "gas", colour: "#9ca3af" },
};
export const STUFF_IDS = Object.keys(STUFF);

export const LAB_TOOLS = ["hot", "cold", "stir", "sieve", "filter", "magnet", "lid", "balloon", "wait", "light"] as const;
export type LabTool = (typeof LAB_TOOLS)[number];

export interface LabProps {
  /** What is in the dish at the start. */
  pot: string[];
  /** What can be put in. */
  shelf?: string[];
  tools: LabTool[];
  /** The temperatures that `hot` and `cold` go through, in °C, and which one it starts at. 20 °C only, if there are none. */
  temps?: number[];
  temp?: number;
}
export interface LabWork {
  /** What the child did: tools, and `+salt` for putting salt in. */
  did: string[];
}
export interface Dish {
  pot: string[];
  /** What was caught by the sieve, the filter or the magnet. */
  tray: string[];
  /** What went into the air. */
  air: string[];
  forms: Record<string, Form>;
  temp: number;
  /** A cold lid catches water vapour, a balloon catches any gas. */
  cover?: "lid" | "balloon";
  /** How much of the water is left, out of 4. */
  level: number;
  days: number;
  /** Every form that something has had, such as "water:solid". */
  been: string[];
  /** What was just seen. */
  note: string;
}

export const nameOf = (id: string, form?: Form) => (form === "solid" ? STUFF[id].solid : form === "gas" ? STUFF[id].gas : undefined) ?? STUFF[id].name;
const does = (id: string, one: string, many: string) => (STUFF[id].many ? many : one);
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);
const MOST = 4;

/** Solid, liquid or gas, at this temperature. Just at its melting point it stays as it was. */
function formAt(id: string, temp: number, was?: Form): Form {
  const { look, melts, boils } = STUFF[id];
  if (look === "liquid" || look === "gas") return look;
  if (melts === undefined || temp < melts) return "solid";
  if (boils !== undefined && temp >= boils) return "gas";
  return temp === melts ? (was === "liquid" ? was : "solid") : "liquid";
}
const wet = (d: Dish) => d.pot.some((id) => d.forms[id] === "liquid");
const seen = (d: Dish): Dish => ({ ...d, been: [...new Set([...d.been, ...d.pot.map((id) => `${id}:${d.forms[id]}`)])] });

export function dishAtStart(spec: LabProps): Dish {
  const temp = spec.temp ?? 20;
  const forms = Object.fromEntries(spec.pot.map((id) => [id, formAt(id, temp)]));
  return seen({ pot: spec.pot, tray: [], air: [], forms, temp, level: MOST, days: 0, been: [], note: "" });
}

/** The water has gone: what was dissolved in it is left behind. */
function dry(d: Dish): string {
  d.pot = d.pot.filter((id) => id !== "water");
  d.air = [...new Set([...d.air, "water"])];
  const left = d.pot.filter((id) => d.forms[id] === "dissolved");
  for (const id of left) d.forms[id] = "solid";
  return left.length ? ` The ${list(left.map((id) => nameOf(id)))} ${left.length > 1 ? "are" : "is"} left behind!` : "";
}
function catchThem(d: Dish, ids: string[]) {
  d.pot = d.pot.filter((id) => !ids.includes(id));
  d.tray = [...d.tray, ...ids];
}
const solids = (d: Dish) => d.pot.filter((id) => d.forms[id] === "solid");

function heat(d: Dish, up: boolean, temps: number[]): string {
  const at = temps.indexOf(d.temp);
  const next = temps[at + (up ? 1 : -1)];
  if (next === undefined) return up ? "That's as hot as it goes." : "That's as cold as it goes.";
  d.temp = next;
  const notes: string[] = [];
  for (const id of [...d.pot]) {
    const was = d.forms[id];
    const { cooks, melts, name } = STUFF[id];
    if (cooks && next >= cooks.at) {
      d.pot = d.pot.map((x) => (x === id ? cooks.to : x));
      d.forms[cooks.to] = "solid";
      notes.push(cooks.says);
    }
    if (was === "dissolved" || melts === undefined) continue;
    const now = formAt(id, next, was);
    d.forms[id] = now;
    if (now === was) {
      if (next === melts) notes.push(id === "water" ? `0 °C! ${was === "solid" ? "The ice is just starting to melt." : "The water is just starting to freeze."}` : `The ${name} is just starting to change.`);
      continue;
    }
    if (now === "gas") {
      const vapour = "The water boils, and turns into water vapour.";
      if (d.cover === "lid") notes.push(`${vapour} The cold lid catches it.`);
      else notes.push(vapour + dry(d));
    } else if (was === "gas") notes.push("The water vapour cools, and turns back into water.");
    else if (now === "liquid") notes.push(`The ${nameOf(id, "solid")} melts.`);
    else notes.push(id === "water" ? "The water freezes. It's ice!" : `The ${name} goes hard again.`);
  }
  const left = d.pot.includes("water") && d.forms.water === "gas" ? d.pot.filter((id) => d.forms[id] === "dissolved") : [];
  for (const id of left) d.forms[id] = "solid"; // under the lid, too, it is left behind
  if (left.length) notes.push(`The ${list(left.map((id) => nameOf(id)))} ${left.length > 1 ? "are" : "is"} left in the dish!`);
  return notes.join(" ") || "Nothing has changed yet.";
}

function stir(d: Dish): string {
  if (!wet(d)) return d.pot.length > 1 ? "Everything is mixed up now." : "Nothing changes.";
  const watery = ["water", "vinegar", "new-liquid"].some((id) => d.pot.includes(id) && d.forms[id] === "liquid"); // vinegar is mostly water
  const gone = watery ? solids(d).filter((id) => STUFF[id].dissolves) : [];
  const stay = solids(d).filter((id) => !gone.includes(id) && STUFF[id].look !== "block");
  for (const id of gone) d.forms[id] = "dissolved";
  const notes = [];
  if (gone.length) notes.push(`The ${list(gone.map((id) => nameOf(id)))} ${gone.length > 1 ? "disappear" : does(gone[0], "disappears", "disappear")} into the ${nameOf(d.pot.find((id) => d.forms[id] === "liquid")!)}.`);
  if (stay.length) notes.push(`The ${list(stay.map((id) => nameOf(id)))} ${stay.length > 1 || STUFF[stay[0]].many ? "swirl about, then sink" : "swirls about, then sinks"}.`);
  return notes.join(" ") || "Nothing changes.";
}

function separate(d: Dish, tool: "sieve" | "filter" | "magnet"): string {
  if (tool === "filter" && !wet(d)) return "A filter is for a liquid. Nothing drips through.";
  const caught = solids(d).filter((id) => (tool === "magnet" ? STUFF[id].magnetic : tool === "filter" || STUFF[id].look === "bits"));
  const names = list(caught.map((id) => nameOf(id, "solid")));
  const stay = caught.length > 1 || (caught.length && STUFF[caught[0]].many);
  catchThem(d, caught);
  if (tool === "magnet") return caught.length ? `The ${names} ${stay ? "jump" : "jumps"} to the magnet!` : "The magnet picks nothing up.";
  const through = d.pot.filter((id) => d.forms[id] !== "gas").map((id) => nameOf(id, d.forms[id]));
  const rest = through.length ? ` The ${list(through)} ${through.length > 1 || STUFF[d.pot[0]].many ? "go" : "goes"} through.` : "";
  return `${caught.length ? `The ${names} ${stay ? "stay" : "stays"} in the ${tool}.` : `The ${tool} catches nothing!`}${rest}`;
}

function aDay(d: Dish): string {
  d.days++;
  if (!d.pot.includes("water") || d.forms.water !== "liquid" || d.cover) return "A day later, nothing has changed.";
  if (d.temp <= 0) return "A day later, nothing has changed.";
  d.level -= d.temp >= 30 ? 4 : d.temp >= 20 ? 2 : 1;
  if (d.level > 0) return "A day later, some of the water has gone into the air.";
  return `A day later, all the water has gone into the air.${dry(d)}`;
}

function react(d: Dish): string {
  if (!["vinegar", "bicarbonate"].every((id) => d.pot.includes(id))) return "";
  d.pot = [...d.pot.filter((id) => id !== "vinegar" && id !== "bicarbonate"), "new-liquid"];
  d.forms["new-liquid"] = "liquid";
  if (d.cover === "balloon") {
    d.pot.push("carbon-dioxide");
    d.forms["carbon-dioxide"] = "gas";
    return " Fizz! A gas is being made, and it blows the balloon up!";
  }
  d.air = [...d.air, "carbon-dioxide"];
  return " Fizz! Bubbles of a new gas go into the air.";
}

/** One thing done. `note` says what was seen. */
export function doIt(spec: LabProps, dish: Dish, op: string): Dish {
  const d: Dish = { ...dish, forms: { ...dish.forms } };
  if (op[0] === "+") {
    const id = op.slice(1);
    d.pot = [...d.pot, id];
    d.forms[id] = formAt(id, d.temp);
    d.note = `In ${does(id, "goes", "go")} the ${nameOf(id, d.forms[id])}.${react(d)}`;
  } else if (op === "hot" || op === "cold") d.note = heat(d, op === "hot", spec.temps ?? []);
  else if (op === "stir") d.note = stir(d);
  else if (op === "sieve" || op === "filter" || op === "magnet") d.note = separate(d, op);
  else if (op === "wait") d.note = aDay(d);
  else if (op === "lid" || op === "balloon") {
    d.cover = d.cover === op ? undefined : op;
    d.note = d.cover ? (op === "lid" ? "The cold lid is on." : "The balloon is on.") : "It's off again.";
  } else {
    const fire = d.pot.filter((id) => STUFF[id].burns);
    d.pot = [...d.pot.filter((id) => !fire.includes(id)), ...(fire.length ? ["ash"] : [])];
    if (fire.length) {
      d.forms.ash = "solid";
      d.air = [...d.air, "smoke"];
    }
    d.note = fire.length ? `The ${list(fire.map((id) => nameOf(id)))} burns, with heat and light. Smoke and gases go up, and a little ash is left.` : "There's nothing to burn.";
  }
  return seen(d);
}
export const dishNow = (spec: LabProps, { did }: LabWork): Dish => did.reduce((d, op) => doIt(spec, d, op), dishAtStart(spec));
/** Whether this can be done now. */
export const canDo = (spec: LabProps, d: Dish, op: string) => (op[0] === "+" ? !d.pot.includes(op.slice(1)) && !d.tray.includes(op.slice(1)) && !d.been.some((x) => x.startsWith(`${op.slice(1)}:`)) : (spec.tools as string[]).includes(op));

/**
 * One thing that must be so. `form`: these are solid, liquid, gas or dissolved, in the dish. `been`: they once were ("water:gas"). `pot` and
 * `tray`: exactly these are there. `air`: these went into the air. `never`: they never were. `days`: it took no longer. `waited`: at
 * least this many days went by. `tried`: at least this many things were done.
 */
export interface LabGoal {
  form?: Record<string, Form>;
  been?: string[];
  never?: string[];
  pot?: string[];
  tray?: string[];
  air?: string[];
  temp?: number;
  days?: number;
  waited?: number;
  tried?: number;
  key?: string;
}
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
export function labIs(w: LabWork, g: LabGoal, spec: LabProps): boolean {
  const d = dishNow(spec, w);
  if (Object.entries(g.form ?? {}).some(([id, form]) => !d.pot.includes(id) || d.forms[id] !== form)) return false;
  if (g.been?.some((x) => !d.been.includes(x))) return false;
  if (g.never?.some((x) => d.been.includes(x))) return false;
  if ((g.pot && !same(g.pot, d.pot)) || (g.tray && !same(g.tray, d.tray))) return false;
  if (g.air?.some((id) => !d.air.includes(id))) return false;
  if (g.temp !== undefined && d.temp !== g.temp) return false;
  return d.days <= (g.days ?? Infinity) && d.days >= (g.waited ?? 0) && w.did.length >= (g.tried ?? 0);
}

/** What is wrong with a bench in a lesson. */
export function labProblems(spec: LabProps & { start: LabWork; goals: LabGoal[] }, answer: LabWork): string[] {
  const out: string[] = [];
  const temps = spec.temps ?? [];
  if (temps.some((t, i) => i && t <= temps[i - 1])) out.push("`temps` must go up");
  if (temps.length && !temps.includes(spec.temp ?? 20)) out.push("it starts at a temperature that isn't in `temps`");
  if (!temps.length && spec.tools.some((t) => t === "hot" || t === "cold")) out.push("`hot` and `cold` need `temps`");
  let d = dishAtStart(spec);
  const done = spec.start.did.length;
  if (spec.start.did.join() !== answer.did.slice(0, done).join()) out.push("the answer must go on from what is already done");
  for (const [i, op] of answer.did.entries()) {
    if (i >= done && (!canDo(spec, d, op) || (op[0] === "+" && !spec.shelf?.includes(op.slice(1))))) out.push(`the answer can't do "${op}" then`);
    d = doIt(spec, d, op);
  }
  return out;
}

const IDS = s.opt(s.arr(s.str(STUFF_IDS), 0, 6));
export const LAB_WORK = s.obj({ did: s.arr(s.str([...LAB_TOOLS, ...STUFF_IDS.map((id) => `+${id}`)]), 0, 40) });
export const LAB_GOAL = s.obj({ form: s.opt(s.record(s.str(["solid", "liquid", "gas", "dissolved"]))), been: s.opt(s.arr(s.text(), 1, 6)), never: s.opt(s.arr(s.text(), 1, 6)), pot: IDS, tray: IDS, air: IDS, temp: s.opt(s.num()), days: s.opt(s.int(0, 9)), waited: s.opt(s.int(1, 9)), tried: s.opt(s.int(1, 9)), key: s.opt(s.text()) });
export const LAB_PROPS = { pot: s.arr(s.str(STUFF_IDS), 0, 5), shelf: s.opt(s.arr(s.str(STUFF_IDS), 1, 5)), tools: s.arr(s.str(LAB_TOOLS), 0, 7), temps: s.opt(s.arr(s.num({ min: -30, max: 110 }), 2, 14)), temp: s.opt(s.num()) };
