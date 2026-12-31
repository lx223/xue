// What Pip does after a right answer: a costume's own pose, a dance, or a greeting that the child can join in with.
// Children collect the dances and greetings as they do decorations (see wardrobe.ts). A costume's pose comes with the costume.
// How each one looks is in src/pip3d/dances.ts and src/pip3d/greetings.ts.
import { type Look, playing } from "./decorations";

// Ids are saved in the child's history: never rename or reuse one. Names are read aloud when tapped.
export const DANCES = [
  { id: "disco", name: "Disco dance" },
  { id: "floss", name: "Floss dance" },
  { id: "twist", name: "Twist" },
  { id: "robot", name: "Robot dance" },
  { id: "chicken", name: "Chicken dance" },
] as const;
export type DanceId = (typeof DANCES)[number]["id"];

export interface Greeting {
  id: "high-five" | "fist-bump" | "handshake" | "salute" | "gong-xi";
  name: string;
  /** Said and shown in place of the usual well done. */
  line: string;
  /** What the button does, for a child who can't see the picture. */
  tap: string;
  /** Whether hands touch. */
  bump?: boolean;
  /** The Chinese name, and how to say it. */
  chinese?: { text: string; note: string };
}
export const GREETINGS: Greeting[] = [
  { id: "high-five", name: "High five", line: "High five!", tap: "Give Pip a high five", bump: true },
  { id: "salute", name: "Kung fu salute", line: "Kung fu salute!", tap: "Salute Pip back", chinese: { text: "抱拳", note: "bào quán" } },
  { id: "fist-bump", name: "Fist bump", line: "Fist bump!", tap: "Bump fists with Pip", bump: true },
  { id: "gong-xi", name: "Gong xi", line: "Gong xi!", tap: "Say gong xi back to Pip", chinese: { text: "恭喜", note: "gōng xǐ: congratulations" } },
  { id: "handshake", name: "Handshake", line: "Shake hands!", tap: "Shake hands with Pip" },
];

export type MoveId = DanceId | Greeting["id"];
export interface Move {
  id: MoveId;
  name: string;
}
/** Everyone has this one from the start, so a new child meets a greeting and can see that there are more. */
export const FIRST_MOVE: MoveId = "high-five";
/** In the order of the shelf. */
export const MOVES: Move[] = [...GREETINGS.slice(0, 1), ...DANCES, ...GREETINGS.slice(1)];
export const findMove = (id: string) => MOVES.find((m) => m.id === id);

/** For the `turn`th tap on Pip outside a lesson, from 0: a greeting, then a celebration, from the moves the child has. Empty is the costume's own pose, or a jump. */
export function playFor(turn: number, owned: ReadonlySet<MoveId>): { dance?: DanceId; greeting?: Greeting } {
  const round = Math.floor(turn / 2);
  const greetings = GREETINGS.filter((g) => owned.has(g.id));
  if (turn % 2 === 0 && greetings.length) return { greeting: greetings[round % greetings.length] };
  const all = [undefined, ...DANCES.filter((d) => owned.has(d.id)).map((d) => d.id)];
  return { dance: all[round % all.length] };
}

/**
 * For the `turn`th right answer on this device, from 0: two celebrations, then a greeting, from the moves the child has.
 * Empty means the costume's own pose, or a jump for joy without one.
 */
export function moveFor(turn: number, look: Look, owned: ReadonlySet<MoveId>): { dance?: DanceId; greeting?: Greeting } {
  const round = Math.floor(turn / 3);
  const place = turn % 3;
  const greetings = GREETINGS.filter((g) => owned.has(g.id));
  if (place === 2 && greetings.length) return { greeting: greetings[round % greetings.length] };
  const dances = DANCES.filter((d) => owned.has(d.id)).map((d) => d.id);
  if (playing(look)) return place && dances.length ? { dance: dances[round % dances.length] } : {};
  const all = [undefined, ...dances];
  return { dance: all[(round * 2 + place) % all.length] };
}
