// Notes as MIDI numbers (60 = middle C), and what to call them. Pure data and rules.

export type Midi = number;

export const MIDDLE_C: Midi = 60;
const LETTERS = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];
const WHITE = [0, 2, 4, 5, 7, 9, 11];

export const isWhite = (m: Midi) => WHITE.includes(m % 12);

/** "C" … "B". Black keys take the letter of the white key below them. */
export const letterOf = (m: Midi) => LETTERS[m % 12];

/** The same key, or one whole octaves away: a microphone can take one for the other. */
export const sameNote = (a: Midi, b: Midi) => (a - b) % 12 === 0;

/** Counts lines and spaces on the stave: next-door white keys are one step apart. */
export const stepOf = (m: Midi) => Math.floor(m / 12) * 7 + "CDEFGAB".indexOf(letterOf(m));

/** The white keys from `low` to `high`. */
export const whiteKeys = (low: Midi, high: Midi): Midi[] =>
  Array.from({ length: high - low + 1 }, (_, i) => low + i).filter(isWhite);

/** What Pip calls a key. The course uses G3 to A4, so only G and A need "low" to tell two keys apart. */
export function keyName(m: Midi): string {
  if (m === MIDDLE_C) return "middle C";
  const name = letterOf(m) + (isWhite(m) ? "" : " sharp");
  if (m < 59) return `low ${name}`;
  return m > 71 ? `high ${name}` : name;
}

export type Hand = "right" | "left";

/** Black keys, for the right hand: fingers 2 and 3 on a two, and 2, 3 and 4 on a three. */
const ON_BLACK: Record<number, number> = { 1: 2, 3: 3, 6: 2, 8: 3, 10: 4 };

/** From 1, the thumb. Both thumbs share middle C, and every other finger has its own key. A4 is a stretch for the little finger. */
export const fingerNumber = (m: Midi) => ON_BLACK[m % 12] ?? Math.min(Math.abs(stepOf(m) - stepOf(MIDDLE_C)), 4) + 1;

const FINGERS = [" thumb", " hand, finger 2", " hand, finger 3", " hand, finger 4", " little finger"];
export const fingerFor = (m: Midi, hand: Hand) => hand + FINGERS[fingerNumber(m) - 1];

/** Where a key is, for a child whose piano isn't on the screen. */
export function whereIs(m: Midi): string {
  const away = stepOf(m) - stepOf(MIDDLE_C);
  if (away === 0) return "It's just left of the two black keys in the middle.";
  const n = Math.abs(away);
  return `It's ${n} white ${n === 1 ? "key" : "keys"} to the ${away > 0 ? "right" : "left"} of middle C.`;
}
