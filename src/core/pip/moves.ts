// What Pip does after a right answer: a costume's own pose, a dance, or a greeting that the child can join in with.
// How each one looks is in src/pip3d/dances.ts and src/pip3d/greetings.ts.
import { type Look, playing } from "./decorations";

export const DANCES = ["disco", "floss", "twist", "robot", "chicken"] as const;
export type DanceId = (typeof DANCES)[number];

export interface Greeting {
  id: "high-five" | "fist-bump" | "handshake" | "salute" | "gong-xi";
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
  { id: "high-five", line: "High five!", tap: "Give Pip a high five", bump: true },
  { id: "salute", line: "Kung fu salute!", tap: "Salute Pip back", chinese: { text: "抱拳", note: "bào quán" } },
  { id: "fist-bump", line: "Fist bump!", tap: "Bump fists with Pip", bump: true },
  { id: "gong-xi", line: "Gong xi!", tap: "Say gong xi back to Pip", chinese: { text: "恭喜", note: "gōng xǐ: congratulations" } },
  { id: "handshake", line: "Shake hands!", tap: "Shake hands with Pip" },
];

export type MoveId = DanceId | Greeting["id"];

/** For the `turn`th right answer on this device, from 0: two celebrations, then a greeting. Empty means the costume's own pose. */
export function moveFor(turn: number, look: Look): { dance?: DanceId; greeting?: Greeting } {
  const round = Math.floor(turn / 3);
  const place = turn % 3;
  if (place === 2) return { greeting: GREETINGS[round % GREETINGS.length] };
  if (!playing(look)) return { dance: DANCES[(round * 2 + place) % DANCES.length] };
  return place ? { dance: DANCES[round % DANCES.length] } : {};
}
