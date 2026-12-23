// What Pip can look like and wear. The 3D shapes are in src/pip3d: bodies.ts and decorations.ts, one for each id here.
export const SLOTS = ["hat", "face", "neck", "back", "hand"] as const;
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

  { id: "round-glasses", name: "Round glasses", slot: "face" },
  { id: "star-glasses", name: "Star glasses", slot: "face" },
  { id: "hero-mask", name: "Hero mask", slot: "face" },
  { id: "red-nose", name: "Red nose", slot: "face" },

  { id: "bow-tie", name: "Bow tie", slot: "neck" },
  { id: "scarf", name: "Stripy scarf", slot: "neck" },
  { id: "medal", name: "Gold medal", slot: "neck" },
  { id: "marble-necklace", name: "Marble necklace", slot: "neck" },
  { id: "flower-garland", name: "Flower garland", slot: "neck" },

  { id: "cape", name: "Hero cape", slot: "back" },
  { id: "butterfly-wings", name: "Butterfly wings", slot: "back" },
  { id: "dino-spikes", name: "Dino spikes", slot: "back" },
  { id: "rocket-pack", name: "Rocket pack", slot: "back" },

  { id: "balloon", name: "Balloon", slot: "hand" },
  { id: "magic-wand", name: "Magic wand", slot: "hand" },
  { id: "football", name: "Football", slot: "hand" },
  { id: "ice-lolly", name: "Ice lolly", slot: "hand" },
] as const satisfies readonly Decoration[];

export type DecorationId = (typeof DECORATIONS)[number]["id"];

const BY_ID = new Map<string, Decoration & { id: DecorationId }>(DECORATIONS.map((d) => [d.id, d]));
export const findDecoration = (id: string) => BY_ID.get(id);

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
] as const;

export type BodyId = (typeof BODIES)[number]["id"];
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

export const PLAIN: Look = { body: "pip", colour: "teal", worn: {} };
