// Which screen is showing, kept in the address (route.ts) and the browser's history. Opening a screen adds to the history.
// ✕ and finishing go back to where it was opened from by replacing it, so the back button never returns to a lesson that
// is over: the leftovers that makes are passed over on the way back.
import { useEffect, useRef, useState } from "react";
import { HOME, linkOf, parentOf, type Route, routeOf } from "./route";

/** Kept with each entry in the browser's history, so it is still there after a refresh. */
interface Entry {
  /** Counts up along the history, to tell back from forward. */
  n: number;
  /** Links to the screens this one was opened from, home first. */
  trail: string[];
  /** The child has just earned a decoration for Pip. */
  earned?: boolean;
}

interface Place extends Entry {
  route: Route;
  /** Changes each time a screen is opened, even the same one again. */
  visit: number;
}

const storedEntry = () => {
  const entry = history.state as Partial<Entry> | null;
  return typeof entry?.n === "number" && Array.isArray(entry.trail) ? (entry as Entry) : undefined;
};

/** Changes the address. Home is the plain one, without a "#". */
function write(how: "pushState" | "replaceState", { n, trail, earned }: Entry, route: Route) {
  history[how]({ n, trail, earned } satisfies Entry, "", linkOf(route) || location.pathname + location.search);
}

/** `allow` can send the child somewhere else instead, such as home once today's time is up. It is asked on every move. */
export function useNavigation(allow: (to: Route) => Route) {
  const latestAllow = useRef(allow);
  latestAllow.current = allow;

  /** The entry to show for a screen. Sent home, a child has nowhere to go back to. */
  const placeFor = (to: Route, entry: Entry, visit: number): Place => {
    const route = latestAllow.current(to);
    const sentHome = route.at === "home" && to.at !== "home";
    return { n: entry.n, trail: sentHome ? [] : entry.trail, earned: entry.earned, route, visit };
  };
  const [place, setPlace] = useState(() => {
    const first = placeFor(routeOf(location.hash), storedEntry() ?? { n: 0, trail: [] }, 0);
    write("replaceState", first, first.route);
    return first;
  });
  const now = useRef(place);
  const show = (next: Place, how: "pushState" | "replaceState" = "replaceState") => {
    write(how, next, next.route);
    now.current = next;
    setPlace(next);
  };

  useEffect(() => {
    const moved = () => {
      const was = now.current;
      const entry = storedEntry();
      const back = entry && entry.n < was.n;
      if (back && entry.trail.length >= was.trail.length) {
        // Not where this screen was opened from, but left over from one that was closed. If there is nothing further
        // back, the child stays here, so this entry has to match what they see.
        now.current = { ...was, n: entry.n };
        write("replaceState", now.current, was.route);
        history.back();
        return;
      }
      const to = routeOf(location.hash);
      const pastTheHold = entry && !back && to.at === "parent"; // forward must not get a child in to Grown-ups
      show(placeFor(pastTheHold ? HOME : to, entry ?? { n: was.n + 1, trail: [] }, was.visit + 1));
    };
    window.addEventListener("popstate", moved);
    return () => window.removeEventListener("popstate", moved);
  }, []);

  return {
    ...place,
    /** Open a screen from this one. */
    go(to: Route) {
      const { n, trail, route, visit } = now.current;
      const next = placeFor(to, { n: n + 1, trail: [...trail, linkOf(route)] }, visit + 1);
      if (linkOf(next.route) !== linkOf(route)) show(next, "pushState");
    },
    /** Open a screen in place of this one: ✕ there leads to where ✕ here would have. */
    swap(to: Route, earned = false) {
      const { n, trail, visit } = now.current;
      show(placeFor(to, { n, trail, earned }, visit + 1));
    },
    /** Give this screen another link, without opening it afresh. */
    rename(route: Route) {
      show({ ...now.current, route });
    },
    /** Close this screen. */
    leave() {
      const { n, trail, route, visit } = now.current;
      const to = trail.length ? routeOf(trail[trail.length - 1]) : parentOf(route);
      show(placeFor(to, { n, trail: trail.slice(0, -1) }, visit + 1));
    },
    goHome() {
      show({ route: HOME, n: now.current.n, trail: [], visit: now.current.visit + 1 });
    },
  };
}
