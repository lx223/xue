// How much music fits, and how many keys. A screen held upright gets two bars a line, so the notes stay big. On its side, four.
import { useSyncExternalStore } from "react";
import type { Midi } from "../../core/piano/notes";
import { MIDDLE_C, whiteKeys } from "../../core/piano/notes";

const WIDE = "(min-width: 660px)";
const SIDEWAYS = "(min-width: 660px) and (orientation: landscape)";
/** Two lines of music fit above the keys, or on their own when the child has a piano. */
const TALL = "(min-height: 740px)";
const TALL_WITHOUT_KEYS = "(min-height: 560px)";

function useMedia(query: string) {
  return useSyncExternalStore(
    (changed) => {
      const m = matchMedia(query);
      m.addEventListener("change", changed);
      return () => m.removeEventListener("change", changed);
    },
    () => matchMedia(query).matches,
  );
}

export function useRoom(keys = true) {
  const wide = useMedia(WIDE);
  const tall = useMedia(keys ? TALL : TALL_WITHOUT_KEYS);
  const sideways = useMedia(SIDEWAYS);
  return { wide, barsPerLine: sideways ? 4 : 2, lineWidth: sideways ? 640 : 330, linesShown: tall ? 2 : 1 };
}

const FEWEST = 6;

/** The keys to show: two octaves where they fit, otherwise the ones the tune needs, so that each is wide enough for a finger. */
export function keyRange(wide: boolean, notes: Midi[]): { low: Midi; high: Midi } {
  if (wide) return { low: 48, high: 72 };
  const low = Math.min(MIDDLE_C, ...notes);
  let high = Math.max(MIDDLE_C, ...notes);
  while (whiteKeys(low, high).length < FEWEST) high++;
  return { low, high };
}
