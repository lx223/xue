// What a session needs from the app. Kept apart from services.ts because it pulls in every widget, and services.ts is
// part of the first download.
import type { UnitId } from "../core/curriculum/types";
import type { Journey } from "../core/journeys/types";
import type { Topic } from "../core/planner/topics";
import { runFinaleSession } from "../core/session/finale";
import { runPractice } from "../core/session/practice";
import { runSession, type SessionDeps, type SessionEnd } from "../core/session/session";
import { runTopicCheck } from "../core/session/topic-check";
import type { Step, StepResponse } from "../core/stages/types";
import { makeRng } from "../core/util/rng";
import { THEMES } from "../content/themes";
import { canRender } from "../widgets/registry";
import { sessionSeed } from "./checks";
import { type Profile, scopeFor, services } from "./services";

/** What the child chose to do. */
export type Activity = { kind: "lesson" | "practice"; unit: UnitId } | { kind: "topic_check"; topic: Topic } | { kind: "finale"; journey: Journey };

/** The session for what the child chose. Without a choice, Pip picks. */
export function startSession(p: Profile, activity?: Activity): Generator<Step, SessionEnd, StepResponse> {
  switch (activity?.kind) {
    case "practice":
      return runPractice(sessionDeps(p), activity.unit);
    case "topic_check":
      return runTopicCheck(sessionDeps(p), activity.topic, scopeFor(p).year);
    case "finale":
      return runFinaleSession(sessionDeps(p), activity.journey);
    default:
      return runSession(sessionDeps(p, activity?.unit));
  }
}

function sessionDeps(p: Profile, chosen?: UnitId): SessionDeps {
  return {
    ...services,
    rng: makeRng(sessionSeed()),
    child: { name: p.name, theme: THEMES[p.theme] },
    reward: p.reward,
    canRender,
    scope: scopeFor(p),
    chosen,
  };
}
