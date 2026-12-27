// True size: choose how long, heavy, full or hot something is, and see it at that size, next to things everyone knows. A ladybird
// of 7 m is as long as 2 cars. What each thing can really be is in REAL, so a wrong size can never be marked right.
import type { IconName } from "../content/icon-names";
import { s } from "../schema";

export type Of = "long" | "heavy" | "holds" | "hot";
/** What each unit measures, how big it is (in millimetres, grams, millilitres or °C), and how it is said for one and for many. */
const UNITS: Record<string, [Of, number, string, string]> = {
  mm: ["long", 1, "millimetre", "millimetres"],
  cm: ["long", 10, "centimetre", "centimetres"],
  m: ["long", 1000, "metre", "metres"],
  km: ["long", 1e6, "kilometre", "kilometres"],
  inches: ["long", 25.4, "inch", "inches"],
  feet: ["long", 304.8, "foot", "feet"],
  yards: ["long", 914.4, "yard", "yards"],
  miles: ["long", 1_609_344, "mile", "miles"],
  g: ["heavy", 1, "gram", "grams"],
  kg: ["heavy", 1000, "kilogram", "kilograms"],
  tonnes: ["heavy", 1e6, "tonne", "tonnes"],
  ounces: ["heavy", 28.35, "ounce", "ounces"],
  pounds: ["heavy", 453.6, "pound", "pounds"],
  stone: ["heavy", 6350, "stone", "stone"],
  ml: ["holds", 1, "millilitre", "millilitres"],
  l: ["holds", 1000, "litre", "litres"],
  pints: ["holds", 568, "pint", "pints"],
  gallons: ["holds", 4546, "gallon", "gallons"],
  "°C": ["hot", 1, "degree Celsius", "degrees Celsius"],
};
export interface Size {
  n: number;
  unit: string;
  of: Of;
  /** In millimetres, grams, millilitres or °C. */
  value: number;
}
/** "1,500 m" as a size. */
export function readSize(text: string): Size | undefined {
  const m = /^([−-]?\d[\d,]*(?:\.\d+)?) ([a-z]+|°C)$/.exec(text);
  const unit = m && Object.hasOwn(UNITS, m[2]) ? UNITS[m[2]] : undefined;
  if (!m || !unit) return undefined;
  const n = Number(m[1].replace("−", "-").replaceAll(",", ""));
  return { n, unit: m[2], of: unit[0], value: n * unit[1] };
}
/** "7 mm" as "7 millimetres", for reading aloud. */
export function saySize(text: string): string {
  const size = readSize(text);
  if (!size) return text;
  const [, , one, many] = UNITS[size.unit];
  return `${size.n < 0 ? "minus " : ""}${Math.abs(size.n).toLocaleString("en-GB")} ${Math.abs(size.n) === 1 ? one : many}`;
}

type Range = [number, number];
export interface Real {
  icon: IconName;
  /** After "the". */
  name: string;
  /** Millimetres, grams, millilitres and °C: from the smallest to the biggest that it can be. */
  long?: Range;
  heavy?: Range;
  holds?: Range;
  hot?: Range;
  /** How its length is talked about. Without this, long. */
  how?: "tall" | "far" | "thick";
}
const [CM, M, KM, KG, L] = [10, 1000, 1e6, 1000, 1000];
/** Ordinary ones of each thing, with plenty to spare on both sides. */
export const REAL = {
  ant: { icon: "ant", name: "ant", long: [2, 13] },
  apple: { icon: "red-apple", name: "apple", heavy: [70, 250] },
  banana: { icon: "banana", name: "banana", long: [12 * CM, 25 * CM], heavy: [80, 220] },
  bath: { icon: "bathtub", name: "bath", long: [1.4 * M, 1.9 * M], holds: [80 * L, 300 * L] },
  bathwater: { icon: "bathtub", name: "bath water", hot: [35, 42] },
  bed: { icon: "bed", name: "bed", long: [1.7 * M, 2.2 * M] },
  book: { icon: "closed-book", name: "book", long: [15 * CM, 35 * CM], heavy: [150, 1500] },
  bucket: { icon: "bucket", name: "bucket", holds: [5 * L, 15 * L] },
  bus: { icon: "bus", name: "bus", long: [9 * M, 14 * M], heavy: [7000 * KG, 18000 * KG] },
  cake: { icon: "birthday-cake", name: "cake", heavy: [400, 4 * KG] },
  car: { icon: "automobile", name: "car", long: [3.4 * M, 5.2 * M], heavy: [800 * KG, 2500 * KG] },
  cat: { icon: "cat", name: "cat", long: [35 * CM, 1 * M], heavy: [2.5 * KG, 7 * KG] },
  child: { icon: "girl", name: "child", long: [95 * CM, 1.6 * M], heavy: [14 * KG, 50 * KG], how: "tall" },
  coin: { icon: "coin", name: "coin", long: [1.5, 3.2], heavy: [3, 13], how: "thick" },
  crayon: { icon: "crayon", name: "crayon", long: [6 * CM, 13 * CM], heavy: [3, 15] },
  dog: { icon: "dog", name: "big dog", heavy: [18 * KG, 60 * KG] },
  door: { icon: "door", name: "door", long: [1.9 * M, 2.5 * M], how: "tall" },
  egg: { icon: "egg", name: "egg", long: [4.5 * CM, 7.5 * CM], heavy: [40, 80] },
  elephant: { icon: "elephant", name: "elephant", long: [2 * M, 7.5 * M], heavy: [2000 * KG, 7000 * KG] },
  envelope: { icon: "envelope", name: "letter", heavy: [4, 100] },
  feather: { icon: "feather", name: "feather", long: [2 * CM, 40 * CM], heavy: [0.005, 3] },
  field: { icon: "goal-net", name: "football pitch", long: [90 * M, 120 * M] },
  freezer: { icon: "ice", name: "freezer", hot: [-24, -15] },
  giraffe: { icon: "giraffe", name: "giraffe", long: [4 * M, 6 * M], heavy: [700 * KG, 1900 * KG], how: "tall" },
  glass: { icon: "glass-of-milk", name: "glass", holds: [150, 450] },
  "grown-up": { icon: "person-standing", name: "tall grown-up", long: [1.75 * M, 2.1 * M], heavy: [50 * KG, 120 * KG], how: "tall" },
  horse: { icon: "horse", name: "horse", heavy: [350 * KG, 900 * KG] },
  "hot chocolate": { icon: "hot-beverage", name: "hot chocolate", hot: [50, 75] },
  house: { icon: "house", name: "house", long: [5 * M, 13 * M], how: "tall" },
  key: { icon: "key", name: "key", long: [3 * CM, 11 * CM], heavy: [3, 60] },
  ladybird: { icon: "lady-beetle", name: "ladybird", long: [4, 11] },
  leaf: { icon: "maple-leaf", name: "leaf", long: [2 * CM, 25 * CM] },
  mountain: { icon: "snow-capped-mountain", name: "snowy mountain", long: [900 * M, 8.9 * KM], how: "tall" },
  mouse: { icon: "mouse", name: "mouse", long: [5 * CM, 20 * CM], heavy: [10, 45] },
  mug: { icon: "hot-beverage", name: "mug", holds: [200, 450] },
  orange: { icon: "tangerine", name: "orange", heavy: [80, 300] },
  oven: { icon: "pizza", name: "pizza oven", hot: [180, 480] },
  "paper clip": { icon: "paperclip", name: "paper clip", long: [2 * CM, 5 * CM], heavy: [0.4, 2] },
  pencil: { icon: "pencil", name: "pencil", long: [8 * CM, 20 * CM], heavy: [3, 12] },
  phone: { icon: "mobile-phone", name: "phone", long: [11 * CM, 18 * CM], heavy: [110, 260] },
  playground: { icon: "playground-slide", name: "playground", long: [15 * M, 120 * M] },
  pool: { icon: "person-swimming", name: "big swimming pool", long: [20 * M, 50 * M], holds: [200_000 * L, 3_000_000 * L] },
  potatoes: { icon: "potato", name: "bag of potatoes", heavy: [1 * KG, 10 * KG] },
  "road to the seaside": { icon: "beach-with-umbrella", name: "road to the seaside", long: [4 * KM, 160 * KM], how: "far" },
  school: { icon: "school", name: "walk to school", long: [200 * M, 4 * KM], how: "far" },
  snail: { icon: "snail", name: "snail", long: [1 * CM, 8 * CM], heavy: [2, 40] },
  "snowy day": { icon: "snowman", name: "snowy day", hot: [-15, 2] },
  sofa: { icon: "couch-and-lamp", name: "sofa", long: [1.4 * M, 3 * M] },
  spoon: { icon: "spoon", name: "teaspoon", long: [10 * CM, 17 * CM], holds: [4, 7] },
  strawberry: { icon: "strawberry", name: "strawberry", long: [1.5 * CM, 6 * CM], heavy: [6, 50] },
  "summer day": { icon: "sun-with-face", name: "summer day", hot: [18, 36] },
  teapot: { icon: "teapot", name: "teapot", holds: [450, 2.2 * L] },
  toothbrush: { icon: "toothbrush", name: "toothbrush", long: [12 * CM, 22 * CM] },
  train: { icon: "train", name: "train", long: [40 * M, 400 * M] },
  // By road or by rail, whichever way they go.
  London: { icon: "world-map", name: "trip from London to Leeds", long: [270 * KM, 340 * KM], how: "far" },
  whale: { icon: "whale", name: "blue whale", long: [20 * M, 33 * M], heavy: [80_000 * KG, 200_000 * KG] },
  worm: { icon: "worm", name: "worm", long: [2 * CM, 35 * CM] },
  you: { icon: "smiling-face-with-smiling-eyes", name: "inside of your body", hot: [36, 37.6] },
} satisfies Record<string, Real>;
export type Thing = keyof typeof REAL;
export const real = (thing: Thing): Real => REAL[thing];

/** Things everyone knows, from small to big: how big, one of them, many of them, a picture, and the thing it is. */
type Mark = [number, string, string, IconName | "sand", Thing?];
const MARKS: Record<Exclude<Of, "hot"> | "tall", Mark[]> = {
  tall: [
    [1, "a grain of sand", "grains of sand", "sand"],
    [10, "the end of your finger", "finger ends", "index-pointing-up"],
    [150, "a pencil", "pencils", "pencil", "pencil"],
    [2000, "a door", "doors", "door", "door"],
    [8000, "a house", "houses", "house", "house"],
  ],
  long: [
    [1, "a grain of sand", "grains of sand", "sand"],
    [10, "the end of your finger", "finger ends", "index-pointing-up"],
    [150, "a pencil", "pencils", "pencil", "pencil"],
    [1000, "a big step", "big steps", "person-walking"],
    [4000, "a car", "cars", "automobile", "car"],
    [11_000, "a bus", "buses", "bus", "bus"],
    [100_000, "a football pitch", "football pitches", "goal-net", "field"],
    [1e6, "a walk of 15 minutes", "walks of 15 minutes", "footprints"],
    [1e7, "a long bike ride", "long bike rides", "person-biking"],
    [1e8, "an hour on the motorway", "hours on the motorway", "racing-car"],
  ],
  heavy: [
    [1, "a paper clip", "paper clips", "paperclip", "paper clip"],
    [9, "a pound coin", "pound coins", "coin", "coin"],
    [100, "a small apple", "small apples", "green-apple", "apple"],
    [1000, "a pineapple", "pineapples", "pineapple"],
    [4000, "a cat", "cats", "cat", "cat"],
    [25_000, "a child", "children", "boy", "child"],
    [500_000, "a horse", "horses", "horse", "horse"],
    [5e6, "an elephant", "elephants", "elephant", "elephant"],
  ],
  holds: [
    [5, "a teaspoon", "teaspoons", "spoon", "spoon"],
    [50, "an egg cup", "egg cups", "egg"],
    [250, "a mug", "mugs", "hot-beverage", "mug"],
    [1000, "a carton of juice", "cartons of juice", "beverage-box"],
    [10_000, "a bucket", "buckets", "bucket", "bucket"],
    [150_000, "a bath", "baths", "bathtub", "bath"],
    [3e7, "a tanker lorry", "tanker lorries", "delivery-truck"],
  ],
};
const TINY: Record<Exclude<Of, "hot">, string> = { long: "smaller than a grain of sand", heavy: "lighter than a paper clip", holds: "only a few drops" };
const HEAT: [upTo: number, string][] = [
  [-6, "as cold as a freezer"],
  [3, "so cold that water turns to ice"],
  [14, "coat and scarf weather"],
  [26, "a nice day"],
  [34, "a hot summer day"],
  [42, "about as warm as you are"],
  [59, "too hot to put your hand in"],
  [94, "hot enough to burn you"],
  [110, "hot enough to boil water"],
  [Infinity, "as hot as an oven"],
];

export interface Beside {
  /** In words: "as long as 2 cars". */
  say: string;
  /** What is drawn next to it, how many, and how much of the thing's size they make up together. */
  icon?: IconName | "sand";
  many?: number;
  part?: number;
}
const round = (x: number) => (x < 20 ? Math.round(x) : x < 100 ? Math.round(x / 5) * 5 : Number(x.toPrecision(2)));
/** What something is like at this size. */
export function beside(thing: Thing, text: string): Beside {
  const size = readSize(text)!;
  const it = real(thing);
  if (size.of === "hot") return { say: HEAT.find(([to]) => size.value <= to)![1] };
  const all = MARKS[size.of === "long" && it.how === "tall" ? "tall" : size.of];
  const marks = all.filter(([, , , , same]) => same !== thing);
  const mark = marks.filter(([big]) => big <= size.value * 1.25).at(-1);
  if (!mark) return { say: size.value * 1.25 < all[0][0] ? TINY[size.of] : `less than ${marks[0][1]}` };
  const many = Math.max(1, round(size.value / mark[0]));
  const what = many === 1 ? mark[1] : `${many.toLocaleString("en-GB")} ${mark[2]}`;
  const how = size.of === "heavy" ? "as heavy as" : size.of === "holds" ? "as much as" : `as ${it.how ?? "long"} as`;
  return { say: `${how} ${what}`, icon: mark[3], many, part: (many * mark[0]) / size.value };
}

export interface SizeItem {
  thing: Thing;
  of: Of;
  /** What can be chosen: "7 mm". One of them, and only one, is true. */
  sizes: string[];
}
export interface SizeProps {
  things: SizeItem[];
}
export interface SizeWork {
  /** Which size is chosen for each thing, counted from 0. −1: none yet. */
  set: number[];
}
export interface SizeGoal {
  /** This one (counted from 0), or all of them, can be true. */
  right?: number | true;
  /** This thing has been given this size, to see what it looks like. */
  try?: { item: number; size: string };
  key?: string;
}
export function isTrue({ thing, of, sizes }: SizeItem, i: number): boolean {
  const range = real(thing)[of];
  const size = sizes[i] === undefined ? undefined : readSize(sizes[i]);
  return !!range && !!size && size.of === of && size.value >= range[0] - 1e-9 && size.value <= range[1] + 1e-9;
}
export function sizeIs(work: SizeWork, g: SizeGoal, { things }: SizeProps): boolean {
  if (g.try && things[g.try.item]?.sizes[work.set[g.try.item]] !== g.try.size) return false;
  if (g.right === undefined) return true;
  return things.every((it, i) => (g.right !== true && g.right !== i) || isTrue(it, work.set[i]));
}
const KIND: Record<Of, string> = { long: "how long something is", heavy: "how heavy something is", holds: "how much something holds", hot: "how hot something is" };
/** What is seen and said when a size is chosen. It never says if it is right. `called`: the size as it is said aloud. */
export function sizeNote({ thing, of }: SizeItem, text: string, called = text): string {
  const { name } = real(thing);
  const size = readSize(text)!;
  if (size.of !== of) return `${sentence(UNITS[size.unit][3])} measure ${KIND[size.of]}!`;
  return `${sentence(called)}${of === "holds" ? ` in the ${name}` : ""}: ${beside(thing, text).say}.`;
}
const sentence = (t: string) => t[0].toUpperCase() + t.slice(1);

export function sizeProblems(spec: SizeProps & { start: SizeWork; goals: SizeGoal[] }, answer: SizeWork): string[] {
  const out: string[] = [];
  const { things, start, goals } = spec;
  things.forEach(({ thing, of, sizes }, n) => {
    if (!real(thing)[of]) out.push(`it isn't written down how ${of} the ${thing} is: add it to REAL`);
    const bad = sizes.filter((t) => !readSize(t));
    if (bad.length) return void out.push(`"${bad[0]}" isn't a size such as "7 mm"`);
    if (new Set(sizes).size < sizes.length) out.push(`${thing}: a size is there twice`);
    const right = sizes.filter((_, i) => isTrue(things[n], i));
    if (right.length !== 1) out.push(`${thing}: exactly one size must be true, but ${right.length ? right.join(" and ") : "none"} can be`);
  });
  for (const [name, { set }] of Object.entries({ start, answer })) {
    if (set.length !== things.length) out.push(`the ${name} needs one number for each thing`);
    else if (set.some((n, i) => n >= things[i].sizes.length)) out.push(`the ${name} chooses a size that isn't there`);
  }
  for (const g of goals) {
    if (typeof g.right === "number" && !things[g.right]) out.push("a goal is about a thing that isn't there");
    if (g.try && !things[g.try.item]?.sizes.includes(g.try.size)) out.push("a goal wants a size that isn't there");
  }
  return out;
}
export const SIZE_WORK = s.obj({ set: s.arr(s.int(-1, 5), 1, 4) });
export const SIZE_GOAL = s.obj({ right: s.opt(s.union(s.lit(true), s.int(0, 3))), try: s.opt(s.obj({ item: s.int(0, 3), size: s.text() })), key: s.opt(s.text()) });
export const SIZE_PROPS = {
  things: s.arr(s.obj({ thing: s.str(Object.keys(REAL) as Thing[]), of: s.str(["long", "heavy", "holds", "hot"]), sizes: s.arr(s.text(), 2, 6) }), 1, 4),
};
