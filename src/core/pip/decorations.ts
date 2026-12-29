// What Pip can look like and wear. The 3D shapes are in src/pip3d: bodies.ts, decorations.ts and outfits.ts, one for each id here.
export const SLOTS = ["hat", "face", "neck", "suit", "feet", "back", "hand"] as const;
export type Slot = (typeof SLOTS)[number];

export interface Decoration {
  id: string;
  /** Read aloud when tapped, so keep it short. */
  name: string;
  slot: Slot;
}

// Ids are saved in the child's history: never rename or reuse one.
export const DECORATIONS = [
  { id: "party-hat", name: "Party hat", slot: "hat" },
  { id: "woolly-hat", name: "Woolly hat", slot: "hat" },
  { id: "wizard-hat", name: "Wizard hat", slot: "hat" },
  { id: "crown", name: "Crown", slot: "hat" },
  { id: "pirate-hat", name: "Pirate hat", slot: "hat" },
  { id: "top-hat", name: "Top hat", slot: "hat" },
  { id: "unicorn-horn", name: "Unicorn horn", slot: "hat" },
  { id: "space-helmet", name: "Space helmet", slot: "hat" },
  { id: "tiara", name: "Tiara", slot: "hat" },
  { id: "dino-hood", name: "Dino hood", slot: "hat" },
  { id: "flower-crown", name: "Flower crown", slot: "hat" },
  { id: "hair-buns", name: "Hair buns", slot: "hat" },
  { id: "feather-crown", name: "Feather crown", slot: "hat" },

  { id: "round-glasses", name: "Round glasses", slot: "face" },
  { id: "star-glasses", name: "Star glasses", slot: "face" },
  { id: "hero-mask", name: "Hero mask", slot: "face" },
  { id: "red-nose", name: "Red nose", slot: "face" },
  { id: "eye-patch", name: "Eye patch", slot: "face" },

  { id: "bow-tie", name: "Bow tie", slot: "neck" },
  { id: "scarf", name: "Stripy scarf", slot: "neck" },
  { id: "medal", name: "Gold medal", slot: "neck" },
  { id: "marble-necklace", name: "Marble necklace", slot: "neck" },
  { id: "flower-garland", name: "Flower garland", slot: "neck" },
  { id: "pearls", name: "Pearl necklace", slot: "neck" },

  { id: "space-suit", name: "Space suit", slot: "suit" },
  { id: "pirate-coat", name: "Pirate coat", slot: "suit" },
  { id: "ball-gown", name: "Ball gown", slot: "suit" },
  { id: "royal-jacket", name: "Royal jacket", slot: "suit" },
  { id: "dino-suit", name: "Dino suit", slot: "suit" },
  { id: "fairy-dress", name: "Fairy dress", slot: "suit" },
  { id: "lotus-clothes", name: "Lotus clothes", slot: "suit" },
  { id: "golden-armour", name: "Golden armour", slot: "suit" },

  { id: "moon-boots", name: "Moon boots", slot: "feet" },
  { id: "pirate-boots", name: "Pirate boots", slot: "feet" },
  { id: "sparkly-shoes", name: "Sparkly shoes", slot: "feet" },
  { id: "royal-boots", name: "Royal boots", slot: "feet" },
  { id: "dino-feet", name: "Dino feet", slot: "feet" },
  { id: "fairy-slippers", name: "Fairy slippers", slot: "feet" },
  { id: "fire-wheels", name: "Fire wheels", slot: "feet" },
  { id: "cloud-boots", name: "Cloud boots", slot: "feet" },

  { id: "cape", name: "Hero cape", slot: "back" },
  { id: "butterfly-wings", name: "Butterfly wings", slot: "back" },
  { id: "dino-spikes", name: "Dino spikes", slot: "back" },
  { id: "rocket-pack", name: "Rocket pack", slot: "back" },
  { id: "parrot", name: "Parrot", slot: "back" },
  { id: "royal-cape", name: "Royal cape", slot: "back" },
  { id: "sky-ribbon", name: "Sky ribbon", slot: "back" },
  { id: "flying-cloud", name: "Flying cloud", slot: "back" },

  { id: "balloon", name: "Balloon", slot: "hand" },
  { id: "magic-wand", name: "Magic wand", slot: "hand" },
  { id: "football", name: "Football", slot: "hand" },
  { id: "ice-lolly", name: "Ice lolly", slot: "hand" },
  { id: "space-flag", name: "Space flag", slot: "hand" },
  { id: "telescope", name: "Telescope", slot: "hand" },
  { id: "bouquet", name: "Bunch of flowers", slot: "hand" },
  { id: "sceptre", name: "Golden sceptre", slot: "hand" },
  { id: "dino-egg", name: "Dino egg", slot: "hand" },
  { id: "universe-ring", name: "Universe ring", slot: "hand" },
  { id: "magic-staff", name: "Magic staff", slot: "hand" },
] as const satisfies readonly Decoration[];

export type DecorationId = (typeof DECORATIONS)[number]["id"];

const BY_ID = new Map<string, Decoration & { id: DecorationId }>(DECORATIONS.map((d) => [d.id, d]));
export const findDecoration = (id: string) => BY_ID.get(id);

export type OutfitId = "astronaut" | "pirate" | "fairy" | "nezha" | "wukong" | "princess" | "prince" | "dinosaur";

export interface Outfit {
  id: OutfitId;
  name: string;
  /** "I'm an astronaut!" */
  iAm: string;
  /** From head to toe, at most one for each place. Every child can collect and wear any of them. */
  pieces: DecorationId[];
}

/**
 * Decorations that belong together. Nezha and Wukong, the Monkey King, are from the old Chinese stories "Investiture of the
 * Gods" and "Journey to the West", and are drawn from those, not from any film or game. The pieces are earned one at a
 * time, like all the others, and can be mixed.
 */
export const OUTFITS: Outfit[] = [
  { id: "astronaut", name: "Astronaut", iAm: "I'm an astronaut!", pieces: ["space-helmet", "space-suit", "moon-boots", "rocket-pack", "space-flag"] },
  { id: "pirate", name: "Pirate", iAm: "I'm a pirate!", pieces: ["pirate-hat", "eye-patch", "pirate-coat", "pirate-boots", "parrot", "telescope"] },
  { id: "fairy", name: "Fairy", iAm: "I'm a fairy!", pieces: ["flower-crown", "fairy-dress", "fairy-slippers", "butterfly-wings", "magic-wand"] },
  { id: "nezha", name: "Nezha", iAm: "I'm Nezha!", pieces: ["hair-buns", "lotus-clothes", "fire-wheels", "sky-ribbon", "universe-ring"] },
  { id: "wukong", name: "Wukong", iAm: "I'm Wukong, the Monkey King!", pieces: ["feather-crown", "golden-armour", "cloud-boots", "flying-cloud", "magic-staff"] },
  { id: "princess", name: "Princess", iAm: "I'm a princess!", pieces: ["tiara", "pearls", "ball-gown", "sparkly-shoes", "bouquet"] },
  { id: "prince", name: "Prince", iAm: "I'm a prince!", pieces: ["crown", "royal-jacket", "royal-boots", "royal-cape", "sceptre"] },
  { id: "dinosaur", name: "Dinosaur", iAm: "I'm a dinosaur!", pieces: ["dino-hood", "dino-suit", "dino-feet", "dino-spikes", "dino-egg"] },
];

export const wearing = (o: Outfit): Look["worn"] => Object.fromEntries(o.pieces.map((id) => [BY_ID.get(id)!.slot, id]));

/** What Pip can be. All of them are free from the start, and so are the colours: they are who Pip is, not a prize. */
export const BODIES = [
  { id: "pip", name: "Pip" },
  { id: "unicorn", name: "Unicorn" },
  { id: "dragon", name: "Dragon" },
  { id: "cat", name: "Cat" },
  { id: "bunny", name: "Bunny" },
  { id: "lion", name: "Lion" },
  { id: "panda", name: "Panda" },
  { id: "robot", name: "Robot" },
  { id: "bee", name: "Bee" },
  { id: "nezha", name: "Nezha" },
  { id: "wukong", name: "Wukong" },
] as const;

export type BodyId = (typeof BODIES)[number]["id"];
/** What Pip says when turned into this. */
export const iAm = (b: (typeof BODIES)[number]) => (b.id === "pip" ? "I'm Pip!" : (OUTFITS.find((o) => o.id === b.id)?.iAm ?? `I'm a ${b.name.toLowerCase()}!`));
export const bodyOf = (id: string) => BODIES.find((b) => b.id === id) ?? BODIES[0];

/** Every body comes in every colour. */
export const COLOURS = [
  { id: "teal", name: "Teal", body: "#14b8a6", light: "#ccfbf1", dark: "#0f766e" },
  { id: "blue", name: "Blue", body: "#4096f5", light: "#dbeafe", dark: "#1d4ed8" },
  { id: "purple", name: "Purple", body: "#9b72f2", light: "#ede9fe", dark: "#6d28d9" },
  { id: "pink", name: "Pink", body: "#f472b6", light: "#fce7f3", dark: "#be185d" },
  { id: "orange", name: "Orange", body: "#fb8c3c", light: "#ffedd5", dark: "#c2410c" },
  { id: "yellow", name: "Yellow", body: "#f7c325", light: "#fef9c3", dark: "#a16207" },
  { id: "green", name: "Green", body: "#6cc644", light: "#ecfccb", dark: "#3f7d20" },
  { id: "grey", name: "Grey", body: "#94a3b8", light: "#f1f5f9", dark: "#475569" },
  { id: "white", name: "White", body: "#f8fafc", light: "#ffe4ec", dark: "#4b5563" },
] as const;

export type ColourId = (typeof COLOURS)[number]["id"];
export const colourOf = (id: string) => COLOURS.find((c) => c.id === id) ?? COLOURS[0];

/** What Pip looks like now: a body, a colour, and at most one decoration in each place. */
export interface Look {
  body: BodyId;
  colour: ColourId;
  worn: Partial<Record<Slot, DecorationId>>;
}

/** Who Pip is dressed up as: the outfit whose clothes Pip has on, or else the body, if it is one of them. */
export const playing = (look: Look): OutfitId | undefined =>
  OUTFITS.find((o) => look.worn.suit && o.pieces.includes(look.worn.suit))?.id ?? OUTFITS.find((o) => o.id === look.body)?.id;

export const PLAIN: Look = { body: "pip", colour: "teal", worn: {} };
