// How much music fits. A screen held upright gets two bars a line, so the notes stay big. On its side, four.
import { useSyncExternalStore } from "react";

const SIDEWAYS = "(min-width: 660px) and (orientation: landscape)";
/** Two lines of music fit above the picture of the keys, or on their own. */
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
  const tall = useMedia(keys ? TALL : TALL_WITHOUT_KEYS);
  const sideways = useMedia(SIDEWAYS);
  return { barsPerLine: sideways ? 4 : 2, lineWidth: sideways ? 640 : 330, linesShown: tall ? 2 : 1 };
}
