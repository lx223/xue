// Where a child is in their journeys, worked out from the curriculum (which holds the journeys), mastery and the event log.
import { findUnit } from "../curriculum/graph";
import type { Curriculum, UnitId } from "../curriculum/types";
import type { TutorEvent } from "../events/types";
import { isSecureOrBetter, type Mastery } from "../learner/mastery";
import type { Journey, JourneyId, Tale } from "./types";

export const subjectOf = (id: JourneyId) => id.split(".")[0];
export const yearOf = (id: JourneyId) => id.split(".")[1];
/** The topic a journey is listed under ("<subject>.<strand>"). */
export const topicOf = (j: Journey) => `${subjectOf(j.id)}.${j.area}`;

const places = new WeakMap<Journey[], Map<UnitId, { journey: Journey; at: number }>>();

/** The journey a lesson belongs to, and its place in it. */
export function placeOf(c: Curriculum, unit: UnitId): { journey: Journey; at: number } | undefined {
  if (!c.journeys) return undefined;
  let map = places.get(c.journeys);
  if (!map) {
    map = new Map(c.journeys.flatMap((journey) => journey.lessons.map((l, at) => [l.unit, { journey, at }] as const)));
    places.set(c.journeys, map);
  }
  return map.get(unit);
}

/** Put the journeys on the curriculum. Their lessons are taught in journey order, before any in the same year that have none. */
export function withJourneys(c: Curriculum, journeys: Journey[]): Curriculum {
  const out: Curriculum = { ...c, journeys };
  const rank = new Map(journeys.flatMap((j) => j.lessons).map((l, i) => [l.unit, i]));
  const groups = new Map<string, Curriculum["units"]>();
  for (const u of c.units) {
    const key = `${u.subject}.${u.year}`;
    groups.set(key, [...(groups.get(key) ?? []), u]);
  }
  const order = new Map<UnitId, number>();
  for (const units of groups.values()) {
    const slots = units.map((u) => u.order).sort((a, b) => a - b);
    [...units]
      .sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || a.order - b.order)
      .forEach((u, i) => order.set(u.id, slots[i]));
  }
  out.units = c.units.map((u) => ({ ...u, order: order.get(u.id)! }));
  return out;
}

export type StopState = "learnt" | "now" | "ahead";

/** A journey as a child sees it, or a storyline. */
export interface JourneyView<T extends Tale = Tale> {
  journey: T;
  lessons: { unit: UnitId; title: string; state: StopState }[];
  learnt: number;
  /** "open" once every lesson is learnt. */
  finale: "locked" | "open" | "done";
}

export const finishedJourneys = (events: TutorEvent[]) => new Set(events.flatMap((e) => (e.type === "journey_finished" ? [e.journey] : [])));
export const startedJourneys = (events: TutorEvent[]) => new Set(events.flatMap((e) => (e.type === "journey_started" ? [e.journey] : [])));

/** `now`: the lesson to mark as the one being done. */
export function viewJourney<T extends Tale>(c: Curriculum, journey: T, mastery: Map<UnitId, Mastery>, events: TutorEvent[], now?: UnitId): JourneyView<T> {
  const lessons = journey.lessons.map(({ unit }) => ({
    unit,
    title: findUnit(c, unit)?.title ?? unit,
    state: (unit === now ? "now" : isSecureOrBetter(mastery.get(unit)) ? "learnt" : "ahead") as StopState,
  }));
  const learnt = journey.lessons.filter((l) => isSecureOrBetter(mastery.get(l.unit))).length;
  const finale = finishedJourneys(events).has(journey.id) ? "done" : learnt === lessons.length ? "open" : "locked";
  return { journey, lessons, learnt, finale };
}

/** The journey the child is on in a subject: the one with the last new lesson, unless it is finished. */
export function currentJourney(c: Curriculum, mastery: Map<UnitId, Mastery>, events: TutorEvent[], subject: string): JourneyView<Journey> | undefined {
  const last = events.filter((e) => e.type === "lesson_started" && e.flow === "learn" && !e.storyline && findUnit(c, e.unit)?.subject === subject).at(-1);
  const place = last && "unit" in last ? placeOf(c, last.unit) : undefined;
  const view = place && viewJourney(c, place.journey, mastery, events);
  return view?.finale === "done" ? undefined : view;
}

/** Journeys the child has started with Pip and learnt every lesson of, but not finished. Pip does the finale next. */
export function finalesDue(c: Curriculum, mastery: Map<UnitId, Mastery>, events: TutorEvent[], subjects: string[]): Journey[] {
  const started = startedJourneys(events);
  return (c.journeys ?? []).filter(
    (j) => started.has(j.id) && subjects.includes(subjectOf(j.id)) && viewJourney(c, j, mastery, events).finale === "open",
  );
}
