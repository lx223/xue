// More tests for the bench: how living things suit the place where they live. The numbers are chosen to be clear.
import type { Rig } from "./experiment";

const SHOWS: Record<string, string> = { arctic: "white", desert: "sandy", wood: "brown" };
const GOES: Record<string, Record<string, number>> = {
  duck: { swim: 8, fly: 20, walk: 4 },
  fish: { swim: 12, fly: 0, walk: 0 },
  penguin: { swim: 16, fly: 0, walk: 2 },
  owl: { swim: 0, fly: 18, walk: 1 },
  rabbit: { swim: 1, fly: 0, walk: 14 },
};
const TRAVELS: Record<string, Record<string, string>> = {
  duck: { swim: "Its webbed feet push the water, like paddles.", fly: "Its wings push the air. Up it goes!", walk: "Waddle, waddle! It can walk, but not fast." },
  fish: { swim: "Its tail pushes it along. Its fins help it to steer.", fly: "A fish has no wings. It stays in the water.", walk: "A fish has no legs. It stays in the water." },
  penguin: { swim: "Whoosh! Its wings work like flippers.", fly: "Flap, flap! It can't take off.", walk: "It takes little steps on its short legs." },
  owl: { swim: "An owl isn't made for swimming. It stays on its branch.", fly: "Its big, wide wings carry it along.", walk: "It hops along. Its feet are made for grabbing." },
  rabbit: { swim: "It doesn't like this! Its paws only push a little water.", fly: "Those are ears, not wings! It stays on the ground.", walk: "Its strong back legs push it along. Hop, hop!" },
};
/** Where each plant belongs, and what goes wrong in the other places. */
const PLANTS: Record<string, { home: string; well: string; else: Record<string, string> }> = {
  cactus: { home: "desert", well: "It's doing well! Its fat stem is full of water.", else: { pond: "It's far too wet. It has gone rotten!", sea: "The salty water has killed it.", mountain: "The water in its stem has frozen!" } },
  lily: { home: "pond", well: "It's doing well! Its flat leaves float in the light.", else: { desert: "It has dried up. Its leaves have no water to float on!", sea: "The salty waves have torn it to bits.", mountain: "Its leaves have frozen." } },
  seaweed: { home: "sea", well: "It's doing well! It bends with the waves, so it doesn't snap.", else: { desert: "It has dried up. It's as crisp as a crisp!", pond: "This water isn't salty. Seaweed can't live here.", mountain: "It has dried out in the icy wind." } },
  fir: { home: "mountain", well: "It's doing well! The snow slides off its sloping branches.", else: { desert: "It has dried up. It can't store water.", pond: "Its roots have drowned.", sea: "The salty water has killed it." } },
};
/** How much is eaten in 10 seconds. */
const EATS: Record<string, { best: string; well: string; else: string }> = {
  spear: { best: "fish", well: "Stab! It's a perfect fishing spear.", else: "It's good at stabbing, but not at this." },
  thick: { best: "seeds", well: "Crack! It works like a nutcracker.", else: "It's good at cracking, but not at this." },
  sieve: { best: "pond", well: "The water runs out, and the food stays in!", else: "It's good at sieving, but not at this." },
  straw: { best: "nectar", well: "Slurp! It gets right down inside the flower.", else: "It's too thin and weak for this." },
};
const DAMP: Record<string, number> = { snail: 8, worm: 9, woodlouse: 7 };
const COLD: Record<string, number> = { 1: 1, 4: 3, 50: 9 };
const SPOTS: Record<string, number> = { 1: 20, 5: 60, 20: 150 };
const CATCHES: Record<string, number> = { 1: 8, 10: 4, 100: 1 };
const DRY_MONTH: Record<string, number> = { big: 1, spines: 0, thin: 1, fat: 6, short: 1, wide: 3 };
const SNOW: Record<string, number> = { cone: 10, wide: 80 };

export const HABITAT_TESTS = {
  travel: {
    dials: { who: { name: "The animal", options: { duck: "a duck", fish: "a fish", penguin: "a penguin", owl: "an owl", rabbit: "a rabbit" } }, how: { name: "It tries to", options: { swim: "swim", fly: "fly", walk: "walk" } } },
    measures: "How far it went",
    most: 20,
    read: ({ who, how }) => [{ value: GOES[who][how], unit: "m" }],
    says: ({ who, how }) => TRAVELS[who][how],
  },
  beast: {
    dials: {
      place: { name: "It lives in", options: { arctic: "the icy Arctic", desert: "a hot desert", wood: "a wood" } },
      coat: { name: "Its fur", options: { thick: "thick", thin: "thin" } },
      feet: { name: "Its feet", options: { wide: "wide", small: "small" } },
      colour: { name: "Its colour", options: { white: "white", sandy: "sandy", brown: "brown" } },
    },
    measures: "How well it suits this place",
    most: 3,
    read: (set) => [{ value: 3 - wrongs(set).length, unit: "" }],
    says: (set) => {
      const wrong = wrongs(set);
      if (wrong[0]) return wrong[0];
      return set.place === "arctic" ? "It's warm, it walks on the snow, and it's hard to see!" : set.place === "desert" ? "It's cool, it walks on the sand, and it's hard to see!" : "It's happy here, and it's hard to see!";
    },
  },
  grower: {
    dials: { plant: { name: "Plant", options: { cactus: "a cactus", lily: "a water lily", seaweed: "seaweed", fir: "a fir tree" } }, place: { name: "It goes in", options: { desert: "a hot desert", pond: "a pond", sea: "the sea", mountain: "a snowy mountain" } } },
    measures: "How well it grows, out of 10",
    most: 10,
    read: ({ plant, place }) => [{ value: PLANTS[plant].home === place ? 10 : 0, unit: "" }],
    says: ({ plant, place }) => (PLANTS[plant].home === place ? PLANTS[plant].well : PLANTS[plant].else[place]),
  },
  log: {
    dials: { who: { name: "The animal", options: { snail: "a snail", worm: "a worm", woodlouse: "a woodlouse" } }, place: { name: "We put it", options: { log: "under the log", stone: "on a hot stone" } } },
    measures: "How damp it is after a while",
    most: 10,
    read: ({ who, place }) => [{ value: place === "log" ? DAMP[who] : 2, unit: "" }],
    says: ({ who, place }) => (place === "log" ? "It's dark and damp. There are dead leaves to eat, too!" : who === "snail" ? "It's drying out! It hides in its shell." : "It's drying out! It hurries back to the dark."),
  },
  huddle: {
    dials: { who: { name: "It's freezing, for", options: { penguins: "penguins", bees: "honeybees" } }, many: { name: "How many", options: { 1: "1", 4: "4", 50: "lots" } }, turns: { name: "In the warm middle", options: { no: "the same ones stay", yes: "they take turns" } } },
    measures: "How warm the coldest one is",
    most: 10,
    read: ({ many, turns }) => [{ value: many === "50" && turns === "no" ? 3 : COLD[many], unit: "" }],
    says: ({ many, turns }) => (many === "1" ? "Brr! The cold gets it from every side." : many === "4" ? "They keep each other a bit warmer." : turns === "no" ? "The middle is warm. But the ones at the edge are freezing!" : "Everyone gets a go in the middle, so nobody gets too cold!"),
  },
  watch: {
    dials: { many: { name: "Zebras", options: { 1: "1", 5: "5", 20: "20" } } },
    measures: "How far off they spot the lion",
    most: 150,
    read: ({ many }) => [{ value: SPOTS[many], unit: "m" }],
    says: ({ many }) => (many === "1" ? "Its head was down in the grass. It nearly got caught!" : many === "5" ? "One of them looked up in time." : "Somebody is always looking up. They ran in plenty of time!"),
  },
  shoal: {
    dials: { many: { name: "Fish", options: { 1: "1", 10: "10", 100: "100" } } },
    measures: "Times the seal caught one, in 10 tries",
    most: 10,
    read: ({ many }) => [{ value: CATCHES[many], unit: "" }],
    says: ({ many }) => (many === "1" ? "The seal follows it, and snap!" : many === "10" ? "The seal finds it harder to pick one." : "So many, all moving! The seal can't pick one out."),
  },
  beak: {
    dials: { beak: { name: "The beak", options: { spear: "long and sharp", thick: "short and thick", sieve: "wide and flat", straw: "thin and curved" } }, food: { name: "The food", options: { fish: "fish", seeds: "hard seeds", pond: "tiny bits in pond water", nectar: "nectar in a flower" } } },
    measures: "Mouthfuls in 10 seconds",
    most: 10,
    read: ({ beak, food }) => [{ value: EATS[beak].best === food ? 9 : beak === "straw" && food !== "pond" ? 0 : 1, unit: "" }],
    says: ({ beak, food }) => (EATS[beak].best === food ? EATS[beak].well : EATS[beak].else),
  },
  thirst: {
    dials: { leaves: { name: "Its leaves", options: { big: "big and flat", spines: "thin spines" } }, stem: { name: "Its stem", options: { thin: "thin", fat: "fat" } }, roots: { name: "Its roots", options: { short: "short", wide: "spread out wide" } } },
    measures: "Water left after a dry month",
    most: 9,
    read: ({ leaves, stem, roots }) => [{ value: Math.max(0, DRY_MONTH[stem] + DRY_MONTH[roots] - (leaves === "big" ? 6 : 0)), unit: "" }],
    says: ({ leaves, stem, roots }) => (leaves === "big" ? "Its big leaves have let nearly all of its water out!" : stem === "thin" ? "It lost very little. But a thin stem can't store much." : roots === "short" ? "It has plenty! But its roots caught only a little of the rain." : "It caught lots of rain, stored it, and kept it in!"),
  },
  snow: {
    dials: { shape: { name: "The tree is", options: { wide: "wide and flat", cone: "shaped like a cone" } } },
    measures: "Snow left on the tree",
    most: 80,
    read: ({ shape }) => [{ value: SNOW[shape], unit: "kg" }],
    says: ({ shape }) => (shape === "cone" ? "The snow slides off!" : "Snap! The snow was too heavy for that branch."),
  },
} satisfies Record<string, Rig>;

/** What doesn't suit the place, the worst first. */
function wrongs({ place, coat, feet, colour }: Record<string, string>): string[] {
  const out: string[] = [];
  if (place === "arctic" && coat === "thin") out.push("Brr! Its thin fur can't keep it warm.");
  if (place === "desert" && coat === "thick") out.push("Phew! Its thick fur makes it much too hot.");
  if (place !== "wood" && feet === "small") out.push(`Its small feet sink into the ${place === "arctic" ? "snow" : "sand"}.`);
  if (SHOWS[place] !== colour) out.push("Its colour shows up here. Everybody can see it coming!");
  return out;
}
