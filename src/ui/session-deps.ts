// What a session needs from the app. Kept apart from services.ts because it pulls in every widget, and services.ts is
// part of the first download.
import type { UnitId } from "../core/curriculum/types";
import { findUnit } from "../core/curriculum/graph";
import { viewJourney } from "../core/journeys/journeys";
import { storylinesFor } from "../core/journeys/storylines";
import { computeMastery } from "../core/learner/mastery";
import { topicsFor } from "../core/planner/topics";
import { runFinaleSession } from "../core/session/finale";
import { runPractice } from "../core/session/practice";
import { runSession, type SessionDeps, type SessionEnd } from "../core/session/session";
import { runTopicCheck } from "../core/session/topic-check";
import type { Step, StepResponse } from "../core/stages/types";
import { makeRng } from "../core/util/rng";
import { THEMES } from "../content/themes";
import { canRender } from "../widgets/registry";
import { sessionSeed } from "./checks";
import type { Activity } from "./route";
import { type Profile, scopeFor, services } from "./services";

/**
 * The session for what the child chose. Without a choice, Pip picks. Undefined if there is no such thing for this child, or
 * it isn't open to them yet: a link can be old, or meant for another child.
 */
export function startSession(p: Profile, activity?: Activity): Generator<Step, SessionEnd, StepResponse> | undefined {
  if (!activity) return runSession(sessionDeps(p));
  const { curriculum, packs, log, clock } = services;
  const storylines = storylinesFor(curriculum, scopeFor(p));
  const teachable = (u: UnitId) => packs[u] !== undefined;
  switch (activity.kind) {
    case "subject":
      return scopeFor(p).subjects.includes(activity.subject) ? runSession({ ...sessionDeps(p), subject: activity.subject }) : undefined;
    case "lesson":
    case "practice": {
      const { kind, unit } = activity;
      if (!teachable(unit) || !findUnit(curriculum, unit)) return undefined;
      return kind === "practice" ? runPractice(sessionDeps(p), unit) : runSession({ ...sessionDeps(p), chosen: unit });
    }
    case "topic_check": {
      const events = log.all();
      const topics = topicsFor(curriculum, computeMastery(events, curriculum), scopeFor(p), teachable, clock.now(), events);
      const topic = topics.find((t) => t.id === activity.topic && t.lessonsToCheck === 0);
      return topic && runTopicCheck(sessionDeps(p), topic, scopeFor(p).year);
    }
    case "finale": {
      const events = log.all();
      const journey = [...(curriculum.journeys ?? []), ...storylines].find((j) => j.id === activity.journey);
      const open = journey && viewJourney(curriculum, journey, computeMastery(events, curriculum), events).finale !== "locked";
      return open ? runFinaleSession(sessionDeps(p), journey) : undefined;
    }
    case "story": {
      const storyline = storylines.find((x) => x.id === activity.storyline);
      return storyline && runSession({ ...sessionDeps(p), storyline });
    }
  }
}

function sessionDeps(p: Profile): SessionDeps {
  return {
    ...services,
    rng: makeRng(sessionSeed()),
    child: { name: p.name, theme: THEMES[p.theme] },
    reward: p.reward,
    canRender,
    scope: scopeFor(p),
  };
}
