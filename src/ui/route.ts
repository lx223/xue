// Every screen has a link, so that a refresh, a bookmark or the browser's back button leads to the same place. Links go
// after a "#", because the site is plain files: the server is only ever asked for the one page, and offline works too.
// This file turns links into screens and back. Whether a lesson exists or is open is checked by the screen itself.
import type { UnitId } from "../core/curriculum/types";
import { isStoryId, type JourneyId } from "../core/journeys/types";
import { FACTORS } from "../core/tables/facts";
import type { RoundPlan } from "../core/tables/memory";

/** What the child chose to do. A topic is "<subject>.<strand>". */
export type Activity =
  | { kind: "lesson" | "practice"; unit: UnitId }
  /** Whatever Pip picks in this subject. */
  | { kind: "subject"; subject: string }
  | { kind: "topic_check"; topic: string }
  /** The finale of a journey or a storyline. */
  | { kind: "finale"; journey: JourneyId }
  /** The next chapter of a storyline, or its finale. */
  | { kind: "story"; storyline: JourneyId };

/** "choose": what to play on. */
export type PianoPlace = { kind: "home" } | { kind: "choose" } | { kind: "lesson"; lesson: string } | { kind: "song"; song: string };

export const PARENT_TABS = ["progress", "content", "widgets", "settings"] as const;
export type ParentTab = (typeof PARENT_TABS)[number];

export type Route =
  | { at: "home" }
  /** The subject ("EN"), topic ("EN.WR") or storyline ("ST.Y2.penguin-in-the-post") that is open. The subjects to choose from are at home. */
  | { at: "choose"; place: string }
  /** Without an activity, Pip picks from every subject. No button leads there. */
  | { at: "session"; activity?: Activity }
  /** Without a round, the choice of tables. */
  | { at: "tables"; round?: RoundPlan }
  | { at: "piano"; place: PianoPlace }
  | { at: "dress" }
  /** What the child can do in a subject. */
  | { at: "can-do"; subject: string }
  | { at: "parent"; tab: ParentTab };

export const HOME: Route = { at: "home" };

/** The link to a screen, such as "#/choose/EN.WR". Home has none: it is the plain address. */
export function linkOf(route: Route): string {
  const path = pathOf(route);
  return path.length ? `#/${path.map(encodeURIComponent).join("/")}` : "";
}

function pathOf(route: Route): string[] {
  switch (route.at) {
    case "home":
      return [];
    case "choose":
      return ["choose", route.place];
    case "session":
      return activityPath(route.activity);
    case "tables":
      if (!route.round) return ["times-tables"];
      return ["times-tables", route.round.kind === "mix" ? "mix" : String(route.round.table)];
    case "piano":
      return ["piano", ...pianoPath(route.place)];
    case "dress":
      return ["dress-up"];
    case "can-do":
      return ["can-do", route.subject];
    case "parent":
      return route.tab === "progress" ? ["grown-ups"] : ["grown-ups", route.tab];
  }
}

function activityPath(activity?: Activity): string[] {
  if (!activity) return ["lesson"];
  switch (activity.kind) {
    case "subject":
      return ["learn", activity.subject];
    case "topic_check":
      return ["topic-check", activity.topic];
    case "finale":
      return ["finale", activity.journey];
    case "story":
      return ["story", activity.storyline];
    default:
      return [activity.kind, activity.unit];
  }
}

function pianoPath(place: PianoPlace): string[] {
  switch (place.kind) {
    case "home":
      return [];
    case "choose":
      return ["instrument"];
    case "lesson":
      return ["lesson", place.lesson];
    case "song":
      return ["song", place.song];
  }
}

/** The screen a link leads to. A link that makes no sense leads home. */
export function routeOf(link: string): Route {
  let path: string[];
  try {
    path = link.replace(/^#?\/?/, "").split("/").map(decodeURIComponent);
  } catch {
    return HOME; // a stray "%"
  }
  const [screen, id, more] = path;
  switch (screen) {
    case "choose":
      return id ? { at: "choose", place: id } : HOME;
    case "learn":
      return id ? { at: "session", activity: { kind: "subject", subject: id } } : HOME;
    case "lesson":
      return id ? { at: "session", activity: { kind: "lesson", unit: id } } : { at: "session" };
    case "practice":
      return id ? { at: "session", activity: { kind: "practice", unit: id } } : HOME;
    case "topic-check":
      return id ? { at: "session", activity: { kind: "topic_check", topic: id } } : HOME;
    case "finale":
      return id ? { at: "session", activity: { kind: "finale", journey: id } } : HOME;
    case "story":
      return id ? { at: "session", activity: { kind: "story", storyline: id } } : HOME;
    case "times-tables": {
      if (id === "mix") return { at: "tables", round: { kind: "mix" } };
      const table = FACTORS.find((n) => String(n) === id);
      return table ? { at: "tables", round: { kind: "table", table } } : { at: "tables" };
    }
    case "piano":
      if (id === "instrument") return { at: "piano", place: { kind: "choose" } };
      if (id === "lesson" && more) return { at: "piano", place: { kind: "lesson", lesson: more } };
      if (id === "song" && more) return { at: "piano", place: { kind: "song", song: more } };
      return { at: "piano", place: { kind: "home" } };
    case "dress-up":
      return { at: "dress" };
    case "can-do":
      return id ? { at: "can-do", subject: id } : HOME;
    case "grown-ups":
      return { at: "parent", tab: PARENT_TABS.find((t) => t === id) ?? "progress" };
    default:
      return HOME;
  }
}

/** Where ✕ leads when the child came straight here by a link, so there is no screen to go back to. */
export function parentOf(route: Route): Route {
  switch (route.at) {
    case "can-do":
      return { at: "choose", place: route.subject };
    case "choose": {
      const [subject, strand] = route.place.split(".");
      return strand && !isStoryId(route.place) ? { at: "choose", place: subject } : HOME;
    }
    case "session": {
      const { activity } = route;
      if (!activity) return HOME;
      if (activity.kind === "subject") return { at: "choose", place: activity.subject };
      if (activity.kind === "topic_check") return { at: "choose", place: activity.topic };
      if (activity.kind === "story") return { at: "choose", place: activity.storyline };
      const id = activity.kind === "finale" ? activity.journey : activity.unit;
      return { at: "choose", place: isStoryId(id) ? id : id.split(".")[0] };
    }
    case "tables":
      return route.round ? { at: "tables" } : { at: "choose", place: "MA" };
    case "piano":
      return route.place.kind === "home" ? HOME : { at: "piano", place: { kind: "home" } };
    default:
      return HOME;
  }
}
