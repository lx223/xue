// More tests for the bench: how living things grow up, and how flowers and other plants make new ones. The numbers are chosen to be clear.
import type { Rig } from "./experiment";

const GROWN: Record<string, string> = { lamb: "sheep", foal: "horse", puppy: "dog", tadpole: "frog", caterpillar: "butterfly" };
const BROODS: Record<string, { born: [count: number, says: string]; grown: [count: number, says: string] }> = {
  elephant: { born: [1, "One big baby! Its mother feeds it milk for years."], grown: [1, "The whole family looked after it."] },
  blackbird: { born: [5, "Five blue eggs in a nest. Both parents bring food to the chicks."], grown: [2, "Most chicks left the nest. But a cat and a cold winter took some."] },
  butterfly: { born: [200, "She lays about 200 eggs on leaves, and flies away."], grown: [2, "Birds, spiders and wasps ate nearly all of them."] },
  frog: { born: [2000, "About 2,000 eggs! Then the parents hop away."], grown: [5, "Fish, newts and beetles ate nearly all of them."] },
};
const POLLEN: Record<string, Record<string, [value: number, says: string]>> = {
  bright: { bee: [9, "Mmm, nectar! The bee carries pollen on its fur."], wind: [1, "This pollen is sticky and heavy. It hardly blows at all."] },
  grass: { bee: [0, "The bee flies past. No bright petals, and no nectar!"], wind: [8, "A cloud of light, dry pollen floats away!"] },
};
const SNIPS: Record<string, Record<string, [value: number, says: string]>> = {
  none: { bees: [9, "Bright petals and a sweet smell. Here they come!"], dust: [9, "The stamens are covered in yellow pollen."], seeds: [9, "Bees brought pollen, and the ovary is full of seeds."] },
  petals: { bees: [1, "Hardly any bees! There's nothing bright to see."], dust: [9, "There's still lots of pollen. Petals don't make it."], seeds: [1, "Hardly any bees came, so hardly any seeds grew."] },
  stamens: { bees: [9, "The bees still come. They like the petals and nectar."], dust: [0, "No pollen at all! The stamens made it."], seeds: [9, "Bees brought pollen from other flowers, so seeds still grew."] },
  carpel: { bees: [9, "The bees still come. They like the petals and nectar."], dust: [9, "There's still lots of pollen! The carpel only catches it."], seeds: [0, "No seeds at all! The egg cells were in the carpel."] },
  sepals: { bees: [3, "Nothing wrapped up the bud, so the cold spoiled the petals."], dust: [4, "Nothing wrapped up the bud, so the cold got in."], seeds: [2, "Nothing wrapped up the bud, so the cold got in."] },
};
const COPIES: Record<string, { new: [now: number, month: number, later: number]; says: string }> = {
  runner: { new: [0, 1, 3], says: "A long stem creeps along, and new plants grow from it!" },
  tuber: { new: [0, 2, 4], says: "The potato's eyes sprout, and each shoot is a new plant!" },
  bulb: { new: [0, 1, 2], says: "The bulb splits under the ground, and makes new bulbs!" },
  cutting: { new: [0, 1, 1], says: "The cut stem grows roots. Now it's a whole new plant!" },
};
const month = (wait: string) => ["0", "4", "10"].indexOf(wait);

export const CYCLE_TESTS = {
  young: {
    dials: {
      baby: { name: "This is", options: { lamb: "a lamb", foal: "a foal", puppy: "a puppy", tadpole: "a tadpole", caterpillar: "a caterpillar" } },
      guess: { name: "It will grow into", options: { sheep: "a sheep", horse: "a horse", dog: "a dog", frog: "a frog", butterfly: "a butterfly", worm: "a worm" } },
    },
    measures: "Were you right?",
    most: 1,
    read: ({ baby, guess }) => [{ value: GROWN[baby] === guess ? 1 : 0, unit: "" }],
    says: ({ baby, guess }) => (GROWN[baby] === guess ? `Yes! The ${baby} grows up to be a ${GROWN[baby]}.` : `Surprise! The ${baby} doesn't turn into a ${guess}.`),
  },
  brood: {
    dials: { animal: { name: "One mother", options: { elephant: "elephant", blackbird: "blackbird", butterfly: "butterfly", frog: "frog" } }, count: { name: "Count", options: { born: "her eggs or babies", grown: "how many grow up" } } },
    measures: "How many",
    most: 2000,
    read: ({ animal, count }) => [{ value: BROODS[animal][count as "born"][0], unit: "" }],
    says: ({ animal, count }) => BROODS[animal][count as "born"][1],
  },
  pollen: {
    dials: { flower: { name: "The flower", options: { bright: "bright and sweet", grass: "small and green" } }, by: { name: "Send", options: { bee: "a bee", wind: "the wind" } } },
    measures: "Flowers that get pollen, out of 10",
    most: 10,
    read: ({ flower, by }) => [{ value: POLLEN[flower][by][0], unit: "" }],
    says: ({ flower, by }) => POLLEN[flower][by][1],
  },
  snip: {
    dials: { gone: { name: "Take away", options: { none: "nothing", petals: "the petals", stamens: "the stamens", carpel: "the carpel", sepals: "the sepals" } }, count: { name: "Then look for", options: { bees: "bees", dust: "pollen", seeds: "seeds" } } },
    measures: "How much, out of 10",
    most: 10,
    read: ({ gone, count }) => [{ value: SNIPS[gone][count][0], unit: "" }],
    says: ({ gone, count }) => SNIPS[gone][count][1],
  },
  copies: {
    dials: { from: { name: "Start with", options: { runner: "a strawberry runner", tuber: "a potato", bulb: "a tulip bulb", cutting: "a cut stem" } }, near: { name: "Next to it", options: { none: "no other plants", other: "another plant" } }, wait: { name: "Wait for", options: { 0: "no time", 4: "4 weeks", 10: "10 weeks" } } },
    measures: "New plants",
    most: 5,
    read: ({ from, wait }) => [{ value: COPIES[from].new[month(wait)], unit: "" }],
    says: ({ from, wait }) => (wait === "0" ? "Nothing new yet. Give it some time!" : COPIES[from].says),
  },
} satisfies Record<string, Rig>;
