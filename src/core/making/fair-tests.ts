// More tests for the bench: plants, and the things that children test in class. The numbers are chosen to be clear.
import type { Rig } from "./experiment";

const PAPER = { writing: "writing paper", tissue: "tissue", kitchen: "kitchen paper" };
const SOAKS: Record<string, number> = { writing: 2, tissue: 6, kitchen: 10 };
const ICE: Record<string, number> = { sun: 20, shade: 40, bare: 1, foil: 1.25, wool: 2 };
/** Minutes for a wet cloth to dry. */
const DRY: Record<string, number> = { 20: 80, 30: 60, 35: 50, 40: 40, 50: 20 };
/** How well each plant grows, from 0 to 1. */
const GROWS: Record<string, Record<string, number>> = {
  bean: { sun: 1, shade: 0.6, dark: 0.2, none: 0, little: 0.6, lots: 1 },
  cactus: { sun: 1, shade: 0.5, dark: 0.2, none: 0.7, little: 1, lots: 0.1 },
  fern: { sun: 0.3, shade: 1, dark: 0.3, none: 0, little: 0.5, lots: 1 },
};
const health = ({ kind, light, water, pot, soil }: Record<string, string>) => GROWS[kind][light] * GROWS[kind][water] * (pot === "many" ? 0.4 : 1) * (soil === "sand" ? 0.5 : 1);
/** Before a test, a plant is this healthy, out of 10. */
const FRESH = 5;
const CLIMBS: Record<string, number> = { hour: 5, half: 15, day: 25 };
const TRAVELS: Record<string, [by: string, says: string]> = {
  dandelion: ["wind", "Its fluff floats far away on the wind!"],
  sycamore: ["wind", "Its wings spin, and the wind carries it away!"],
  burr: ["animal", "Its hooks stick to the fur, and it gets a ride!"],
  berry: ["animal", "It gets eaten! Later, the seeds drop out far away."],
  coconut: ["sea", "It floats away, across the sea!"],
};
const WASHED: Record<string, number> = { bare: 90, net: 40, plants: 20, both: 10 };
const HOLDS: Record<string, number> = { flat: 10, arch: 40, zigzag: 100 };
const WATER_IN: Record<string, number> = { none: 12, bank: 6, wall: 1 };
const COST: Record<string, number> = { none: 0, bank: 2, wall: 9 };
/** A spinner never takes quite the same time twice. On its third drop, a gust of wind holds it up. */
const WOBBLE = [0, 0.1, 1.6, 0.1, -0.1];
const GUST = 2;
const HEAVY: Record<string, number> = { nothing: 0, egg: 60, apple: 100 };

export const FAIR_TESTS = {
  plant: {
    dials: {
      kind: { name: "The plant", options: { bean: "a bean plant", cactus: "a cactus", fern: "a fern" } },
      light: { name: "It stands", options: { sun: "in the sun", shade: "in the shade", dark: "in the dark" } },
      water: { name: "Water", options: { none: "none", little: "a little", lots: "lots" } },
      pot: { name: "In one pot", options: { one: "1 plant", many: "10 plants" } },
      soil: { name: "It grows in", options: { soil: "good soil", sand: "only sand" } },
      when: { name: "Look again in", options: { day: "1 day", weeks: "2 weeks" } },
    },
    measures: "How healthy it is, out of 10",
    most: 10,
    read: (set) => [{ value: set.when === "day" ? FRESH : Math.round(health(set) * 10), unit: "" }],
    says: (set) => {
      const { kind, light, water, pot, soil } = set;
      if (set.when === "day") return "Nothing has changed yet.";
      if (health(set) >= 0.7) return "It's strong and green!";
      if (water === "none") return "It has drooped! It had no water.";
      if (kind === "cactus" && water === "lots") return "Its roots have gone rotten!";
      if (light === "dark") return "It's thin and pale.";
      if (kind === "fern" && light === "sun") return "Its leaves are brown and dry.";
      if (pot === "many") return "They are all small. There isn't enough for everyone!";
      if (soil === "sand") return "It's small, and its leaves are yellow.";
      return "It's alive, but it isn't very strong.";
    },
  },
  seed: {
    dials: { water: { name: "Water", options: { none: "no water", some: "water" } }, warm: { name: "The place", options: { cold: "a cold fridge", warm: "a warm room" } }, light: { name: "The light", options: { light: "in the light", dark: "in the dark" } } },
    measures: "Seeds that started to grow",
    most: 10,
    read: ({ water, warm }) => [{ value: water === "none" ? 0 : warm === "warm" ? 9 : 1, unit: "" }],
    says: ({ water, warm }) => (water === "none" ? "Nothing! The seeds are still dry." : warm === "warm" ? "Roots go down, and shoots come up!" : "It's too cold for most of them."),
  },
  celery: {
    dials: { time: { name: "Wait for", options: { hour: "1 hour", half: "half a day", day: "1 day" } }, leaves: { name: "The celery", options: { on: "has its leaves", off: "has no leaves" } } },
    measures: "How high the blue water got",
    most: 25,
    read: ({ time, leaves }) => [{ value: leaves === "on" ? CLIMBS[time] : CLIMBS[time] / 5, unit: "cm" }],
    says: ({ time, leaves }) => (leaves === "off" ? "The blue has only climbed a little." : time === "day" ? "The blue has got to the leaves!" : "The blue is climbing up the stem."),
  },
  spread: {
    dials: { seed: { name: "The seed", options: { dandelion: "dandelion fluff", sycamore: "a sycamore seed", burr: "a burr with hooks", berry: "a berry", coconut: "a coconut" } }, by: { name: "Send", options: { wind: "some wind", animal: "a fox", sea: "a wave" } } },
    measures: "What happened",
    most: 1,
    read: () => [],
    says: ({ seed, by }) => (TRAVELS[seed][0] === by ? TRAVELS[seed][1] : "It stays under its parent plant."),
  },
  ramp: {
    dials: { blocks: { name: "Blocks", options: { 1: "1", 2: "2", 3: "3", 4: "4" } }, car: { name: "The car", options: { red: "red", blue: "blue" } }, floor: { name: "The floor", options: { wood: "wood", carpet: "carpet" } } },
    measures: "How far the car rolled",
    most: 80,
    read: ({ blocks, floor }) => [{ value: +blocks * (floor === "wood" ? 20 : 10), unit: "cm" }],
    says: ({ blocks, floor }) => (floor === "carpet" ? "The carpet slows it down." : +blocks > 2 ? "Whee! It rolls a long way." : "It rolls, and soon it stops."),
  },
  soak: {
    dials: { paper: { name: "The paper", options: PAPER }, size: { name: "The size", options: { small: "small", big: "big" } } },
    measures: "Drops it soaked up",
    most: 20,
    read: ({ paper, size }) => [{ value: SOAKS[paper] * (size === "big" ? 2 : 1), unit: "" }],
    says: ({ paper }) => (paper === "kitchen" ? "It drinks up the water!" : paper === "tissue" ? "It soaks up some of the water." : "Most of the water runs off."),
  },
  ice: {
    dials: { place: { name: "The place", options: { sun: "in the sun", shade: "in the shade" } }, wrap: { name: "Wrapped in", options: { bare: "nothing", foil: "foil", wool: "wool" } }, size: { name: "The ice", options: { small: "small", big: "big" } } },
    measures: "Minutes until it melted",
    most: 160,
    read: ({ place, wrap, size }) => [{ value: ICE[place] * ICE[wrap] * (size === "big" ? 2 : 1), unit: "" }],
    says: ({ place, wrap }) => (wrap === "wool" ? "The wool keeps the heat out, so it melts slowly." : place === "sun" ? "The Sun melts it fast!" : "It's cooler here, so it lasts longer."),
  },
  cloth: {
    dials: { warm: { name: "The air is", options: { 20: "20 °C", 30: "30 °C", 35: "35 °C", 40: "40 °C", 50: "50 °C" } } },
    measures: "Minutes to dry",
    most: 80,
    read: ({ warm }) => [{ value: DRY[warm], unit: "" }],
    says: ({ warm }) => (+warm >= 40 ? "It dries fast!" : "Drip, drip. It takes a while."),
  },
  slope: {
    dials: { cover: { name: "On the slope", options: { bare: "nothing", net: "a net", plants: "plants", both: "plants and a net" } }, rain: { name: "The rain", options: { light: "light", heavy: "heavy" } } },
    measures: "Soil washed away, in grams",
    most: 90,
    read: ({ cover, rain }) => [{ value: WASHED[cover] * (rain === "light" ? 0.5 : 1), unit: "g" }],
    says: ({ cover }) => (cover === "bare" ? "Look at all that mud!" : cover === "net" ? "The net holds some of the soil." : "The roots hold the soil in place."),
  },
  bridge: {
    dials: { shape: { name: "Fold the paper", options: { flat: "flat", arch: "into an arch", zigzag: "in zigzags" } }, sheets: { name: "Sheets", options: { 1: "1", 2: "2", 4: "4" } } },
    measures: "What it held, in grams",
    most: 400,
    read: ({ shape, sheets }) => [{ value: HOLDS[shape] * +sheets, unit: "g" }],
    says: ({ shape }) => (shape === "flat" ? "It sags. It can't hold much!" : shape === "arch" ? "The arch holds quite a lot." : "The folds make it stiff and strong!"),
  },
  flood: {
    dials: { river: { name: "By the river", options: { none: "nothing", bank: "a low bank", wall: "a high wall" } }, trees: { name: "Up the hill", options: { no: "no trees", yes: "lots of trees" } } },
    measures: "Water in the village",
    most: 12,
    read: ({ river, trees }) => [{ value: Math.max(1, WATER_IN[river] - (trees === "yes" ? 4 : 0)), unit: "cm" }],
    says: ({ river, trees }) => {
      const cost = COST[river] + (trees === "yes" ? 1 : 0);
      return `${river === "wall" ? "But fish and birds lose their homes. " : ""}${cost ? `It costs ${cost} bags of gold.`.replace("1 bags", "1 bag") : "It's free, but everyone gets wet!"}`;
    },
  },
  spinner: {
    dials: { wings: { name: "Its wings", options: { short: "short", long: "long" } } },
    measures: "Seconds to land",
    most: 5,
    read: ({ wings }, before = 0) => [{ value: Math.round(((wings === "short" ? 2 : 3) + WOBBLE[before % WOBBLE.length]) * 10) / 10, unit: "s" }],
    says: (_, before = 0) => (before % WOBBLE.length === GUST ? "Whoosh! A gust of wind held it up." : "It spins all the way down."),
  },
  scales: {
    dials: { thing: { name: "On the scales", options: { nothing: "nothing", egg: "an egg", apple: "an apple" } }, zero: { name: "The scales", options: { off: "just as they are", on: "set to 0 first" } } },
    measures: "What the scales say",
    most: 110,
    read: ({ thing, zero }) => [{ value: HEAVY[thing] + (zero === "off" ? 5 : 0), unit: "g" }],
    says: ({ thing, zero }) => (thing === "nothing" ? (zero === "off" ? "Nothing on them, but they say 5 g!" : "Nothing on them, and they say 0 g.") : "The number stays still."),
  },
} satisfies Record<string, Rig>;
