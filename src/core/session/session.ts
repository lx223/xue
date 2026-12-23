// A session: greet → mixed review of what is due → one learn flow → celebrate → goodbye.
// When the child chose the lesson themselves, there's no placement and no small talk around it.
import type { Curriculum, UnitId } from "../curriculum/types";
import { effectivePrereqs, getUnit } from "../curriculum/graph";
import type { ContentPack } from "../content/types";
import type { EventLog } from "../events/store";
import type { TutorEventBody } from "../events/types";
import { computeMastery } from "../learner/mastery";
import { chosenCandidate, eligible, takeTurns } from "../planner/planner";
import type { Picker } from "../planner/picker";
import { validatePlan } from "../planner/picker";
import type { LineBank } from "../buddy/lines";
import { line } from "../buddy/lines";
import type { Clock } from "../util/clock";
import type { Rng } from "../util/rng";
import type { ChildProfile, StageContext, Step, StepResponse } from "../stages/types";
import { runFlow } from "./flows";
import { runMixedReview } from "./mixed-review";
import { placementDone, placementScope, runPlacement } from "./placement";
import type { LearnerScope } from "../planner/scope";

export interface Reward {
  goal: number; // number of units learnt (secure or better)
  text: string; // e.g. "a trip to the park"
}

export interface SessionDeps {
  curriculum: Curriculum;
  packs: Record<UnitId, ContentPack>;
  log: EventLog;
  clock: Clock;
  rng: Rng;
  picker: Picker;
  lines: LineBank;
  child: ChildProfile;
  reward?: Reward;
  /** Which widget types the UI can render (default: every built widget). Items needing others are skipped. */
  canRender?: (widgetType: string) => boolean;
  /** Child's school year and enabled subjects. With it: placement quick check once, year-qualified planning. */
  scope?: LearnerScope;
  /** The lesson the child chose. Without it, Pip picks. */
  chosen?: UnitId;
}

/** What the app should do once a session has ended. */
export interface SessionEnd {
  /** Go straight on to practising this lesson. */
  practiseNext?: UnitId;
}

export interface SessionSummary extends SessionEnd {
  reviewed: UnitId[];
  learnt?: UnitId;
  result?: string;
  /** Units the planner would have offered but that have no content yet. */
  noContent: UnitId[];
}

export function* runSession(d: SessionDeps): Generator<Step, SessionSummary, StepResponse> {
  const log = (e: TutorEventBody) => d.log.append(e, d.clock.now());
  const priorEvents = d.log.all();
  const firstTime = !priorEvents.some((e) => e.type === "session_started");
  log({ type: "session_started", ...(d.chosen ? { chosen: true } : {}) });

  const teachable = (u: UnitId) => d.packs[u] !== undefined;
  const before = computeMastery(d.log.all(), d.curriculum);
  const lastWin = [...before.values()]
    .filter((m) => m.securedAt)
    .sort((a, b) => (b.securedAt ?? 0) - (a.securedAt ?? 0))[0];
  const name = d.child.name;
  const greet = firstTime || !lastWin ? "greet_first" : "greet_back";
  if (firstTime || !d.chosen) {
    yield {
      kind: "say",
      mood: "wave",
      cta: "Let's go!",
      line: line(d.lines, greet, d.rng, {
        name,
        lastWin: lastWin ? getUnit(d.curriculum, lastWin.unit).title.toLowerCase() : undefined,
      }),
    };
  }

  // First session for this school year: a short quick check to find gaps in earlier years.
  let planFrom = before;
  const placement = d.scope && placementScope(d.scope);
  if (placement?.subjects.length && !d.chosen && !placementDone(d.log.all(), placement)) {
    yield* runPlacement({
      curriculum: d.curriculum,
      packs: d.packs,
      scope: placement,
      ctx: { child: d.child, rng: d.rng, lines: d.lines, log, canRender: d.canRender },
    });
    planFrom = computeMastery(d.log.all(), d.curriculum);
  }

  const elig = eligible(d.curriculum, planFrom, d.clock.now(), { teachable, scope: d.scope });
  elig.learn = takeTurns(elig.learn, d.curriculum, d.log.all());
  let plan = d.picker.plan(elig);
  if (!validatePlan(plan, elig)) plan = { reviews: [], main: elig.learn[0], options: [] }; // picker went off-piste
  if (d.chosen) {
    const chosen = d.chosen;
    plan = { reviews: plan.reviews.filter((r) => r.unit !== chosen), main: chosenCandidate(chosen, planFrom.get(chosen)), options: [] };
  }

  const asked = new Set<string>();
  // The planner only offers units with packs, so a missing pack here means a picker bug: skip, don't crash.
  const ctxFor = (unit: UnitId): StageContext | undefined => {
    const pack = d.packs[unit];
    if (!pack) return undefined;
    const u = getUnit(d.curriculum, unit);
    // A chosen lesson is always taught: a poor warm-up doesn't send the child back to something else.
    const prereqsTaught = unit === d.chosen ? [] : effectivePrereqs(d.curriculum, u, teachable);
    return { unit: u, pack, child: d.child, rng: d.rng, lines: d.lines, log, canRender: d.canRender, asked, prereqsTaught };
  };

  const reviewed = yield* runMixedReview(plan.reviews.map((r) => ctxFor(r.unit)).filter((ctx) => ctx !== undefined));
  const summary: SessionSummary = { reviewed, noContent: elig.noContent };

  const mainCtx = plan.main ? ctxFor(plan.main.unit) : undefined;
  if (plan.main && mainCtx) {
    const u = mainCtx.unit;
    const pack = mainCtx.pack;
    yield { kind: "say", mood: "happy", cta: "OK!", line: pack.intro.replace("{name}", name) };
    log({ type: "lesson_started", unit: u.id, flow: plan.main.flow });
    const result = yield* runFlow(plan.main.flow, mainCtx);
    log({ type: "lesson_ended", unit: u.id, result });
    summary.learnt = u.id;
    summary.result = result;
    if (result === "secure" || result === "known") {
      yield { kind: "celebrate", stars: 1, line: pack.win.replace("{name}", name) };
    } else if (plan.main.flow === "again") {
      yield { kind: "say", mood: "happy", line: line(d.lines, "again_done", d.rng, { name }) };
    }
  } else if (plan.reviews.length === 0) {
    yield { kind: "say", mood: "wow", line: line(d.lines, "all_done", d.rng, { name }) };
  }

  if (d.reward) {
    const after = computeMastery(d.log.all(), d.curriculum);
    const done = [...after.values()].filter((m) => m.state === "secure" || m.state === "learnt").length;
    const doneBefore = [...before.values()].filter((m) => m.state === "secure" || m.state === "learnt").length;
    const vars = { done, goal: d.reward.goal, reward: d.reward.text, name };
    if (done >= d.reward.goal && doneBefore < d.reward.goal) {
      yield { kind: "celebrate", stars: 3, line: line(d.lines, "reward_reached", d.rng, vars) };
    } else if (done < d.reward.goal && done > doneBefore) {
      yield { kind: "say", mood: "happy", line: line(d.lines, "reward_progress", d.rng, vars) };
    }
  }

  if (!d.chosen) yield { kind: "say", mood: "wave", cta: "Bye!", line: line(d.lines, "goodbye", d.rng, { name }) };
  log({ type: "session_ended" });
  return summary;
}
