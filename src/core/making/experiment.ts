// A test bench: choose how to set it up, press Go, and read what happened. Each result is kept, so that tests can be compared.
// The results are worked out here, the same every time.
import { s } from "../schema";
import { FAIR_TESTS } from "./fair-tests";
import { BODY_TESTS } from "./body-tests";
import { CYCLE_TESTS } from "./cycle-tests";
import { PAST_TESTS } from "./past-tests";
import { HABITAT_TESTS } from "./habitat-tests";

export interface Reading {
  value: number;
  unit: string;
  /** Whose it is, where one test measures two things. */
  of?: string;
}
interface Dial {
  name: string;
  options: Record<string, string>;
}
export interface Rig {
  dials: Record<string, Dial>;
  /** What is measured. */
  measures: string;
  /** The most that can be read, for the length of the bars. */
  most: number;
  /** `before`: how many times this same test was done before. Most tests read the same each time. */
  read: (set: Settings, before?: number) => Reading[];
  /** What was seen. */
  says: (set: Settings, before?: number) => string;
}
/** Which option each dial is on. */
export type Settings = Record<string, string>;

const SURFACE = { ice: "ice", wood: "wood", carpet: "carpet", sandpaper: "sandpaper" };
const ROLL: Record<string, number> = { ice: 3, wood: 1.5, carpet: 0.6, sandpaper: 0.4 };
const PUSH: Record<string, number> = { small: 0.6, medium: 1.2, big: 2 };
const DRAG: Record<string, number> = { ice: 1, wood: 4, carpet: 7, sandpaper: 9 };
/** Seconds to fall 5 metres through air. With no air, everything takes 1 second. */
const FALL: Record<string, number> = { apple: 1, ball: 1, feather: 4, sheet: 2.5, screwed: 1.1 };
const THINGS = { apple: "an apple", ball: "a bowling ball", feather: "a feather", sheet: "a flat sheet of paper", screwed: "a ball of paper" };
const CHUTE: Record<string, number> = { none: 0.8, small: 1.4, medium: 2, wide: 2.8 };
const SWIM: Record<string, number> = { box: 12, ball: 8, fish: 4 };
/** Where the pivot is, as how far the load and the hand are from it. */
const ARMS: Record<string, [load: number, hand: number]> = { load: [1, 3], middle: [2, 2], hand: [3, 1] };
const LOAD = 30;
const NEWTONS = { 10: "10 N", 30: "30 N", 90: "90 N" };
const PULLS = { 20: "20 N", 40: "40 N", 60: "60 N" };
/** Wobbles in a second. */
const WOBBLE: Record<string, number> = { short: 440, medium: 220, long: 110 };
/** A string wobbles faster when it is short, tight or thin: how many times as fast. */
const STRING: Record<string, number> = { short: 2, tight: 1.5, thin: 2 };
const FELT: Record<string, [push: string, pull: string]> = {
  trolley: ["It starts to move, away from me!", "It starts to move, towards me!"],
  rolling: ["It slows down, and stops.", "It speeds up!"],
  sponge: ["It squashes! Its shape has changed.", "It stretches! Its shape has changed."],
  wall: ["It doesn't move, but I can feel my push.", "It doesn't move, but I can feel my pull."],
};
const HIT: Record<string, number> = { gentle: 50, hard: 80 };
const HOP: Record<string, number> = { gentle: 5, hard: 30 };
const AWAY: Record<string, number> = { 1: 90, 10: 70, 100: 50 };
const round = (n: number) => Math.round(n * 10) / 10;

/** What the lever needs, in newtons, to lift the load. */
export const needed = (pivot: string) => (LOAD * ARMS[pivot][0]) / ARMS[pivot][1];

export const RIGS = {
  ...FAIR_TESTS,
  ...HABITAT_TESTS,
  ...BODY_TESTS,
  ...CYCLE_TESTS,
  ...PAST_TESTS,
  force: {
    dials: { thing: { name: "The thing", options: { trolley: "a trolley", rolling: "a trolley rolling to me", sponge: "a sponge", wall: "a wall" } }, force: { name: "The force", options: { push: "push", pull: "pull" } } },
    measures: "What happened",
    most: 1,
    read: () => [],
    says: ({ thing, force }) => FELT[thing][force === "push" ? 0 : 1],
  },
  roll: {
    dials: { surface: { name: "The floor", options: SURFACE }, push: { name: "The push", options: { small: "small", medium: "medium", big: "big" } }, load: { name: "The car", options: { empty: "empty", full: "full of bricks" } } },
    measures: "How far it went",
    most: 6,
    read: ({ surface, push, load }) => [{ value: round(ROLL[surface] * PUSH[push] * (load === "full" ? 0.5 : 1)), unit: "m" }],
    says: ({ surface }) => (ROLL[surface] > 1 ? "It slides along!" : "The rough floor grips, and slows it down."),
  },
  shoe: {
    dials: { surface: { name: "The floor", options: SURFACE }, load: { name: "The shoe", options: { empty: "empty", full: "with a brick in it" } } },
    measures: "The pull it needed",
    most: 18,
    read: ({ surface, load }) => [{ value: DRAG[surface] * (load === "full" ? 2 : 1), unit: "N" }],
    says: ({ surface, load }) => (DRAG[surface] * (load === "full" ? 2 : 1) < 5 ? "Only a small pull was needed." : "It grips! It needed a big pull."),
  },
  fall: {
    dials: { left: { name: "On the left", options: THINGS }, right: { name: "On the right", options: THINGS }, air: { name: "The room", options: { air: "with air", none: "with no air" } } },
    measures: "Time to land",
    most: 4,
    read: ({ left, right, air }) => [left, right].map((x) => ({ value: air === "none" ? 1 : FALL[x], unit: "s", of: THINGS[x as keyof typeof THINGS] + (air === "none" ? ", no air" : "") })),
    says: ({ left, right, air }) => {
      const [a, b] = air === "none" ? [1, 1] : [FALL[left], FALL[right]];
      return Math.abs(a - b) < 0.2 ? "They land at about the same time!" : `${THINGS[(a < b ? left : right) as keyof typeof THINGS].replace(/^a/, "A")} lands first.`;
    },
  },
  chute: {
    dials: { chute: { name: "The parachute", options: { none: "none", small: "small", medium: "medium", wide: "wide" } }, load: { name: "It carries", options: { one: "one egg", three: "three eggs" } } },
    measures: "Time to land",
    most: 3,
    read: ({ chute, load }) => [{ value: round(CHUTE[chute] * (load === "three" && chute !== "none" ? 0.75 : 1)), unit: "s" }],
    says: ({ chute, load }) => (CHUTE[chute] * (load === "three" ? 0.75 : 1) >= 2 ? "A slow fall, and a soft landing." : "Splat! It fell too fast."),
  },
  swim: {
    dials: { shape: { name: "The shape", options: { box: "a box", ball: "a ball", fish: "a fish" } } },
    measures: "Time to swim across",
    most: 12,
    read: ({ shape }) => [{ value: SWIM[shape], unit: "s" }],
    says: ({ shape }) => (shape === "fish" ? "The water slides past!" : shape === "box" ? "The water pushes back on the flat front." : "Some water pushes back."),
  },
  lever: {
    dials: { pivot: { name: "The pivot is", options: { load: "near the rock", middle: "in the middle", hand: "near my hand" } }, push: { name: "I push with", options: NEWTONS } },
    measures: "How high the rock went",
    most: 90,
    read: ({ pivot, push }) => [{ value: +push >= needed(pivot) ? ARMS[pivot][0] * 10 : 0, unit: "cm" }],
    says: ({ pivot, push }) => (+push < needed(pivot) ? "It won't budge!" : `Up it goes! My hand moved ${ARMS[pivot][1] * 10} cm.`),
  },
  tug: {
    dials: { left: { name: "The pull to the left", options: PULLS }, right: { name: "The pull to the right", options: PULLS } },
    measures: "The force left over",
    most: 60,
    read: ({ left, right }) => [{ value: Math.abs(+right - +left), unit: "N" }],
    says: ({ left, right }) => (left === right ? "Nothing is left over, so the box stays still." : `The box speeds up to the ${+left > +right ? "left" : "right"}.`),
  },
  gears: {
    dials: { teeth: { name: "The second gear", options: { 8: "8 teeth", 12: "12 teeth", 24: "24 teeth", 48: "48 teeth" } } },
    measures: "Turns of the blue gear",
    most: 3,
    read: ({ teeth }) => [{ value: 24 / +teeth, unit: "" }],
    says: ({ teeth }) => `It turns the opposite way${+teeth < 24 ? ", and faster!" : +teeth > 24 ? ", and slower." : ", just as fast."}`,
  },
  pulley: {
    dials: { ropes: { name: "The load hangs from", options: { 1: "1 rope", 2: "2 ropes", 4: "4 ropes" } } },
    measures: "The pull it needs",
    most: 120,
    read: ({ ropes }) => [{ value: 120 / +ropes, unit: "N" }],
    says: ({ ropes }) => `To lift it 1 metre, I pull ${ropes} ${ropes === "1" ? "metre" : "metres"} of rope.`,
  },
  ruler: {
    dials: { length: { name: "Over the edge", options: { short: "a short bit", medium: "half of it", long: "a long bit" } }, pluck: { name: "The twang", options: { gentle: "gentle", hard: "hard" } } },
    measures: "Wobbles in one second",
    most: 440,
    read: ({ length }) => [{ value: WOBBLE[length], unit: "" }],
    says: ({ length, pluck }) => `A ${pluck === "hard" ? "loud" : "quiet"}, ${length === "short" ? "high" : length === "long" ? "low" : "middling"} note.`,
  },
  string: {
    dials: {
      length: { name: "Length", options: { long: "long", short: "short" } },
      pull: { name: "Pulled", options: { loose: "loose", tight: "tight" } },
      thick: { name: "Width", options: { thick: "thick", thin: "thin" } },
    },
    measures: "Wobbles in one second",
    most: 600,
    read: (set) => [{ value: Object.values(set).reduce((n, x) => n * (STRING[x] ?? 1), 100), unit: "" }],
    says: (set) => {
      const n = Object.values(set).filter((x) => STRING[x]).length;
      return ["Twang! That's a very low note.", "A higher note!", "A much higher note!", "Ting! That's the highest note."][n];
    },
  },
  drum: {
    dials: { hit: { name: "The hit", options: { gentle: "gentle", hard: "hard" } }, hand: { name: "Then", options: { off: "let it ring", on: "touch the skin" } } },
    measures: "How high the rice hops",
    most: 30,
    read: ({ hit }) => [{ value: HOP[hit], unit: "mm" }],
    says: ({ hit, hand }) => `The rice ${hit === "hard" ? "leaps" : "hops a little"}, and the sound is ${hit === "hard" ? "loud" : "quiet"}.${hand === "on" ? " Then the skin stops, and so does the sound!" : ""}`,
  },
  bell: {
    dials: { through: { name: "Between the bell and me", options: { air: "air", water: "water", wood: "wood", none: "nothing at all" } } },
    measures: "How loud it is, in decibels (dB)",
    most: 80,
    read: ({ through }) => [{ value: through === "none" ? 0 : 70, unit: "dB" }],
    says: ({ through }) => (through === "none" ? "Silence! There's nothing there to vibrate." : `Ding! The ${through} vibrates, all the way to my ear.`),
  },
  walk: {
    dials: { far: { name: "How far away I stand", options: { 1: "1 metre", 10: "10 metres", 100: "100 metres" } }, hit: { name: "The bell is hit", options: { hard: "hard", gentle: "gently" } } },
    measures: "How loud it is, in decibels (dB)",
    most: 90,
    read: ({ far, hit }) => [{ value: AWAY[far] - (hit === "gentle" ? HIT.hard - HIT.gentle : 0), unit: "dB" }],
    says: ({ far }) => (far === "1" ? "Loud and clear!" : far === "10" ? "Fainter now." : "I can only just hear it."),
  },
} satisfies Record<string, Rig>;
export type RigName = keyof typeof RIGS;
export const RIG_NAMES = Object.keys(RIGS) as RigName[];
export const rigOf = (spec: { rig: RigName }): Rig => RIGS[spec.rig];

export interface TestProps {
  rig: RigName;
  /** The dials that can't be moved. */
  stuck?: string[];
}
export interface TestWork {
  set: Settings;
  /** The tests done, in order. */
  tests: Settings[];
}
export const turnDial = (w: TestWork, dial: string, to: string): TestWork => ({ ...w, set: { ...w.set, [dial]: to } });
export const runTest = (w: TestWork): TestWork => ({ ...w, tests: [...w.tests, w.set] });

/** How many times a test had been done before: the nth one, counted from 0. */
export const timesBefore = (tests: Settings[], n: number) => tests.slice(0, n).filter((t) => fits(t, tests[n])).length;
const fits = (set: Settings, some: Settings) => Object.entries(some).every(([dial, x]) => set[dial] === x);
/** The most tests that change this one dial and nothing else. */
export function fairTests(tests: Settings[], dial: string): number {
  const others = (t: Settings) => JSON.stringify(Object.entries(t).filter(([d]) => d !== dial).sort());
  return Math.max(0, ...tests.map((t) => new Set(tests.filter((u) => others(u) === others(t)).map((u) => u[dial])).size));
}

/**
 * One thing that must be done. `tested`: a test with each of these. `fair`: this many tests that change only this dial. `reads`: the last test
 * read at least and at most this (its first reading). `same`: one test (with these settings) was done this many times. `last`: how the last test was set up.
 */
export interface TestGoal {
  tested?: Settings[];
  fair?: { dial: string; tests: number };
  reads?: { least?: number; most?: number };
  last?: Settings;
  same?: { times: number; of?: Settings };
  key?: string;
}
export function testIs(w: TestWork, g: TestGoal, spec: TestProps): boolean {
  if (g.tested?.some((some) => !w.tests.some((t) => fits(t, some)))) return false;
  if (g.fair && fairTests(w.tests, g.fair.dial) < g.fair.tests) return false;
  const last = w.tests.at(-1);
  if (!last) return false;
  if (g.same && !w.tests.some((t, n) => fits(t, g.same!.of ?? {}) && timesBefore(w.tests, n) + 1 >= g.same!.times)) return false;
  if (g.last && !fits(last, g.last)) return false;
  if (!g.reads) return true;
  const value = rigOf(spec).read(last, timesBefore(w.tests, w.tests.length - 1))[0]?.value ?? 0;
  return value >= (g.reads.least ?? -Infinity) && value <= (g.reads.most ?? Infinity);
}

/** What is wrong with a test bench in a lesson. */
export function testProblems(spec: TestProps & { start: TestWork; goals: TestGoal[] }, answer: TestWork): string[] {
  const out: string[] = [];
  const { dials } = rigOf(spec);
  const known = (set: Settings, all?: boolean) => {
    for (const [d, x] of Object.entries(set)) if (!dials[d]?.options[x]) out.push(`"${spec.rig}" has no "${d}: ${x}"`);
    if (all) for (const d of Object.keys(dials)) if (!set[d]) out.push(`"${d}" isn't set`);
  };
  for (const w of [spec.start, answer]) [w.set, ...w.tests].forEach((x) => known(x, true));
  for (const g of spec.goals) [...(g.tested ?? []), g.last ?? {}, g.same?.of ?? {}].forEach((x) => known(x));
  for (const d of [...(spec.stuck ?? []), ...spec.goals.flatMap((g) => g.fair?.dial ?? [])]) if (!dials[d]) out.push(`"${spec.rig}" has no "${d}"`);
  for (const t of [answer.set, ...answer.tests]) for (const d of spec.stuck ?? []) if (t[d] !== spec.start.set[d]) out.push(`the answer changes "${d}", which is stuck`);
  return out;
}

const SET = s.record(s.text());
export const TEST_WORK = s.obj({ set: SET, tests: s.arr(SET, 0, 12) });
export const TEST_GOAL = s.obj({ tested: s.opt(s.arr(SET, 1, 4)), fair: s.opt(s.obj({ dial: s.text(), tests: s.int(2, 4) })), reads: s.opt(s.obj({ least: s.opt(s.num()), most: s.opt(s.num()) })), last: s.opt(SET), same: s.opt(s.obj({ times: s.int(2, 6), of: s.opt(SET) })), key: s.opt(s.text()) });
export const TEST_PROPS = { rig: s.str(RIG_NAMES), stuck: s.opt(s.arr(s.text(), 1, 6)) };
