// Typing with the keys of a keyboard. The caret stays at the end, so a slip is mended by deleting back to it.
import { s } from "../schema";

export interface TypeWork {
  text: string;
}
/** Exactly these words (`anyCase`: capitals don't matter). A new line is "\n". */
export interface TypeGoal {
  text: string;
  anyCase?: boolean;
  key?: string;
}

export const LONGEST = 60;
export const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"] as const;

export const type = (w: TypeWork, letters: string): TypeWork => (w.text.length + letters.length <= LONGEST ? { text: w.text + letters } : w);
export const rubOut = (w: TypeWork): TypeWork => ({ text: w.text.slice(0, -1) });

export const TYPE_WORK = s.obj({ text: s.str() });
export const TYPE_GOAL = s.obj({ text: s.text(), anyCase: s.opt(s.bool()), key: s.opt(s.text()) });
export const typed = (w: TypeWork, g: TypeGoal): boolean => (g.anyCase ? w.text.toLowerCase() === g.text.toLowerCase() : w.text === g.text);
