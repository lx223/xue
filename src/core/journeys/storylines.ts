// A storyline runs across subjects. The child starts one; from then on Pip carries on with it, a chapter at a time, until
// its finale is done. A chapter is an ordinary lesson, so what the child learns counts everywhere else too.
import type { Curriculum, UnitId } from "../curriculum/types";
import type { TutorEvent } from "../events/types";
import { isSecureOrBetter, type Mastery } from "../learner/mastery";
import type { LearnerScope } from "../planner/scope";
import { finishedJourneys, type JourneyView, subjectOf } from "./journeys";
import { isStoryId, type JourneyId, type Storyline, type Tale } from "./types";

export const isStoryline = (tale: Tale): tale is Storyline => isStoryId(tale.id);
/** The view, if it is of a storyline. */
export const storyView = (view: JourneyView | undefined) => (view && isStoryline(view.journey) ? (view as JourneyView<Storyline>) : undefined);

/** The storylines of a child's year. They need every subject in the story: half of it would make no sense. */
export const storylinesFor = (c: Curriculum, scope: LearnerScope): Storyline[] =>
  (c.storylines ?? []).filter((x) => x.id.split(".")[1] === scope.year && x.lessons.every((l) => scope.subjects.includes(subjectOf(l.unit))));

/** The next chapter to learn. None once it's time for the finale. */
export const nextChapter = (story: Storyline, mastery: Map<UnitId, Mastery>): UnitId | undefined =>
  story.lessons.find((l) => !isSecureOrBetter(mastery.get(l.unit)))?.unit;

/**
 * The storyline that Pip carries on with: the last one the child was in, if it isn't finished. After a chapter that didn't
 * go well, Pip teaches something else before trying it again.
 */
export function storylineOn(c: Curriculum, mastery: Map<UnitId, Mastery>, events: TutorEvent[], scope: LearnerScope): Storyline | undefined {
  const lastIn = new Map<JourneyId, number>(); // the place in the log of the last time the child was in each story
  let last: { unit: UnitId; storyline?: JourneyId; ended?: boolean } | undefined; // the last lesson
  events.forEach((e, i) => {
    if (e.type === "journey_started") lastIn.set(e.journey, i);
    if (e.type === "lesson_started") {
      last = { unit: e.unit, storyline: e.storyline };
      if (e.storyline) lastIn.set(e.storyline, i);
    }
    if (e.type === "lesson_ended" && last) last.ended = true;
  });
  const finished = finishedJourneys(events);
  const story = storylinesFor(c, scope)
    .filter((x) => lastIn.has(x.id) && !finished.has(x.id))
    .sort((a, b) => lastIn.get(b.id)! - lastIn.get(a.id)!)[0];
  const wentBadly = story && last?.ended && last.storyline === story.id && !isSecureOrBetter(mastery.get(last.unit));
  return wentBadly ? undefined : story;
}
