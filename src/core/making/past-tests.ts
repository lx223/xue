// More tests for the bench: soil, layers of rock, clues from the past, and what parents pass on. The numbers are chosen to be clear.
import type { Rig } from "./experiment";

const SOILS: Record<string, Record<string, [value: number, says: string]>> = {
  sandy: { drain: [9, "Whoosh! It runs straight through the big gaps."], damp: [1, "It's nearly dry. The water has gone."], grow: [4, "It dries out fast, so the plant droops."] },
  clay: { drain: [1, "It sits on top in a puddle. Clay is packed so tight!"], damp: [9, "It's still wet and sticky."], grow: [4, "The roots are stuck in cold, wet clay."] },
  loam: { drain: [5, "Some runs through, and some stays."], damp: [6, "It's still nicely damp."], grow: [9, "Water, air and humus. Just what a plant needs!"] },
};
const AGES: Record<string, [age: number, fossil: string]> = { A: [10, "bone"], B: [90, "leaf"], C: [200, "shell"], D: [450, "trilobite"] };
const HORSES: Record<string, { height: number; toes: number }> = { 55: { height: 40, toes: 4 }, 30: { height: 60, toes: 3 }, 0: { height: 160, toes: 1 } };
const KIN: Record<string, [same: boolean, says: string]> = {
  trunk: [true, "They both have a long trunk!"],
  tusks: [true, "They both have tusks. The mammoth's are longer, and curl round."],
  hair: [false, "The mammoth has a thick, warm coat. The elephant has hardly any hair."],
  home: [false, "Mammoths lived where it was freezing. Elephants live where it's hot."],
};
const SUSPECTS: Record<string, Record<string, [fits: boolean, says: string]>> = {
  dragon: { prints: [false, "A dragon's foot would be huge! These prints are tiny."], bite: [false, "One dragon bite, and the biscuit would be gone!"], fur: [false, "Dragons have scales, not fur. And nobody has ever found one!"] },
  duck: { prints: [false, "A duck has webbed feet. These prints have tiny toes."], bite: [false, "A duck has no teeth. These are tooth marks!"], fur: [false, "A duck has feathers, not fur."] },
  mouse: { prints: [true, "Tiny toes, just the right size. They match!"], bite: [true, "Two tiny front teeth. They match!"], fur: [true, "Soft grey fur, just the same. It matches!"] },
};
const CLIFF: Record<string, number> = { 1950: 40, 1975: 30, 2000: 20, 2025: 10 };
const EARS: Record<string, string> = { mum: "pointed", dad: "floppy" };
const COAT: Record<string, string> = { mum: "curly", dad: "smooth" };
const TAIL: Record<string, string> = { mum: "short", dad: "long" };
const PASSED: Record<string, [pups: number, says: string]> = {
  coat: [4, "All four have a black and white coat! It's in their DNA."],
  legs: [4, "All four will grow long legs, like Rosie's. It's in their DNA."],
  whistle: [0, "They just wag their tails! They'll have to learn it, like Rosie did."],
  nick: [0, "Every ear is perfect! Rosie got that nick from a thorn bush."],
};
/** How many white copies of the instruction each parent carries, out of two. */
const WHITES: Record<string, number> = { red: 0, hidden: 1, white: 2 };
const whites = (a: string, b: string) => WHITES[a] * WHITES[b];

const FLOWER = { red: "red, with an all-red family", hidden: "red, with one white parent", white: "white" };

export const PAST_TESTS = {
  drain: {
    dials: { soil: { name: "The soil", options: { sandy: "sandy", clay: "clay", loam: "loam" } }, test: { name: "Test", options: { drain: "how fast water runs through", damp: "how damp it is next day", grow: "how well a bean grows" } } },
    measures: "Score, out of 10",
    most: 10,
    read: ({ soil, test }) => [{ value: SOILS[soil][test][0], unit: "" }],
    says: ({ soil, test }) => SOILS[soil][test][1],
  },
  strata: {
    dials: { dig: { name: "Dig in layer", options: { A: "A", B: "B", C: "C", D: "D" } } },
    measures: "Age, in millions of years",
    most: 450,
    read: ({ dig }) => [{ value: AGES[dig][0], unit: "" }],
    says: ({ dig }) => (dig === "D" ? "A trilobite! It lived in the sea, long before the dinosaurs." : `A fossil ${AGES[dig][1]}! It's as old as the layer it's in.`),
  },
  horse: {
    dials: { when: { name: "Go to", options: { 55: "55 million years ago", 30: "30 million years ago", 0: "today" } }, count: { name: "Measure its", options: { height: "height", toes: "toes" } } },
    measures: "Height in centimetres, or toes on a front foot",
    most: 160,
    read: ({ when, count }) => [{ value: HORSES[when][count as "toes"], unit: "" }],
    says: ({ when, count }) => (when === "55" ? (count === "toes" ? "Four little toes, good for soft forest ground." : "It's only as big as a dog!") : when === "30" ? (count === "toes" ? "Three toes, and the middle one is the biggest." : "It's bigger, about as tall as a sheep.") : count === "toes" ? "One big toe, with a hard hoof. Good for running!" : "A horse today is taller than most children."),
  },
  kin: {
    dials: { look: { name: "Compare their", options: { trunk: "trunk", tusks: "tusks", hair: "coats", home: "homes" } } },
    measures: "Are they the same?",
    most: 1,
    read: ({ look }) => [{ value: KIN[look][0] ? 1 : 0, unit: "" }],
    says: ({ look }) => KIN[look][1],
  },
  suspect: {
    dials: { who: { name: "Was it a", options: { dragon: "dragon", duck: "duck", mouse: "mouse" } }, clue: { name: "Check the", options: { prints: "footprints", bite: "bite marks", fur: "fur on the plate" } } },
    measures: "Does the clue match?",
    most: 1,
    read: ({ who, clue }) => [{ value: SUSPECTS[who][clue][0] ? 1 : 0, unit: "" }],
    says: ({ who, clue }) => SUSPECTS[who][clue][1],
  },
  cliff: {
    dials: { year: { name: "Find a photo taken", options: { 1950: "in 1950", 1975: "in 1975", 2000: "in 2000", 2025: "in 2025" } } },
    measures: "Metres from the house to the edge",
    most: 40,
    read: ({ year }) => [{ value: CLIFF[year], unit: "" }],
    says: ({ year }) => (year === "1950" ? "Lots of garden! The edge is far away." : year === "2025" ? "Careful! The edge is very close, and there are more rocks in the sea." : "The edge is nearer, and there are fallen rocks in the sea."),
  },
  pups: {
    dials: {
      coat: { name: "Its coat", options: { mum: "mum's curls", dad: "dad's smooth coat" } },
      ears: { name: "Its ears", options: { mum: "mum's pointed ears", dad: "dad's floppy ears" } },
      tail: { name: "Its tail", options: { mum: "mum's short tail", dad: "dad's long tail" } },
    },
    measures: "Things it got from mum, out of 3",
    most: 3,
    read: ({ coat, ears, tail }) => [{ value: [coat, ears, tail].filter((x) => x === "mum").length, unit: "" }],
    says: ({ coat, ears, tail }) => `A pup with a ${COAT[coat]} coat, ${EARS[ears]} ears and a ${TAIL[tail]} tail!`,
  },
  passed: {
    dials: { what: { name: "Rosie has", options: { coat: "a black and white coat", legs: "long legs", whistle: "learnt to come to a whistle", nick: "a nick in her ear" } } },
    measures: "New puppies with it, out of 4",
    most: 4,
    read: ({ what }) => [{ value: PASSED[what][0], unit: "" }],
    says: ({ what }) => PASSED[what][1],
  },
  cross: {
    dials: { one: { name: "One parent", options: FLOWER }, two: { name: "The other", options: FLOWER } },
    measures: "White flowers, out of 4 young",
    most: 4,
    read: ({ one, two }) => [{ value: whites(one, two), unit: "" }],
    says: ({ one, two }) => {
      const n = whites(one, two);
      if (n === 1) return "One is white! Both parents carried a white instruction, and it got both.";
      if (n === 4) return "All white! There's no red instruction to pass on.";
      return n ? "Two are red, and two are white." : one === "red" && two === "red" ? "All red! There's no white in this family." : "All red! But some carry a hidden white instruction.";
    },
  },
} satisfies Record<string, Rig>;
