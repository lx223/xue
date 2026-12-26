// Everyday things that children test in lessons: in a circuit, or with a magnet. The name says what a thing is made of,
// because that decides what it does.
import type { IconName } from "./content/icon-names";

interface Kind {
  icon: IconName;
  /** How well electricity gets through. */
  flow: "good" | "poor" | "none";
  /** Pulled by a magnet. */
  magnetic?: boolean;
}

export const THINGS = {
  "steel spoon": { icon: "spoon", flow: "good", magnetic: true },
  "steel key": { icon: "key", flow: "good", magnetic: true },
  "steel paper clip": { icon: "paperclip", flow: "good", magnetic: true },
  "steel bolt": { icon: "nut-and-bolt", flow: "good", magnetic: true },
  "steel scissors": { icon: "scissors", flow: "good", magnetic: true },
  "steel can": { icon: "canned-food", flow: "good", magnetic: true },
  "copper coin": { icon: "coin", flow: "good" },
  "gold ring": { icon: "ring", flow: "good" },
  "gold crown": { icon: "crown", flow: "good" },
  "pencil lead": { icon: "pencil", flow: "poor" },
  "plastic spoon": { icon: "spoon", flow: "none" },
  "shiny plastic spoon": { icon: "spoon", flow: "none" }, // looks just like the steel one
  "plastic ruler": { icon: "straight-ruler", flow: "none" },
  "plastic bottle": { icon: "lotion-bottle", flow: "none" },
  "wooden log": { icon: "wood", flow: "none" },
  "glass cup": { icon: "tumbler-glass", flow: "none" },
  "rubber glove": { icon: "gloves", flow: "none" },
  "rubber balloon": { icon: "balloon", flow: "none" },
  "wax crayon": { icon: "crayon", flow: "none" },
  "wool scarf": { icon: "scarf", flow: "none" },
  "clay brick": { icon: "brick", flow: "none" },
} as const satisfies Record<string, Kind>;

export type Thing = keyof typeof THINGS;
export const THING_NAMES = Object.keys(THINGS) as Thing[];
export const isThing = (x: string): x is Thing => x in THINGS;
/** The class that colours a picture to match what the thing is made of (widgets.css). */
export const thingClass = (t: string) => (t === "plastic spoon" ? "thing-plastic" : t === "gold ring" ? "thing-gold" : undefined);
export const isMagnetic = (t: Thing) => !!(THINGS[t] as Kind).magnetic;
