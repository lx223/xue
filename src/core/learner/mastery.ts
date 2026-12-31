import type { Curriculum, UnitId } from "../curriculum/types";
import { masteryRule } from "../curriculum/types";
import { findUnit } from "../curriculum/graph";
import type { TutorEvent } from "../events/types";
import { DAY } from "../util/clock";

export type MasteryState = "unknown" | "learning" | "secure" | "learnt" | "needs_review";

export interface Mastery {
  unit: UnitId;
  state: MasteryState;
  taughtAt?: number;
  securedAt?: number; // quiz passed (or check showed they already knew it)
  learntAt?: number; // first passed re-check
  lastRevisitAt?: number;
  lastRevisitPassed?: boolean;
  revisitPasses: number; // since it was last (re)learnt
  nextReview?: number;
  quizFails: number;
  misconceptions: Record<string, number>;
  /** Below the child's year but found missing (placement quick check, or a step back): offer it to learn. */
  gap?: boolean;
}

// Spaced re-check intervals after each successful re-check (days). First re-check uses the unit's revisitAfterDays.
const SPACING_DAYS = [7, 21, 60];

export const isSecureOrBetter = (m?: Pick<Mastery, "state">) => m?.state === "secure" || m?.state === "learnt";

/**
 * The lessons learnt so far, counted as they were at the time: ids to the lesson each one is part of now.
 * A child who learnt two lessons that were later joined into one still has two.
 */
export function lessonsEarned(events: TutorEvent[]): Map<string, UnitId> {
  const out = new Map<string, UnitId>();
  for (const e of events) {
    // The same two results that make a lesson "secure" in computeMastery.
    if (e.type === "stage_result" && ((e.stage === "quiz" && e.outcome === "pass") || (e.stage === "check" && e.outcome === "known"))) out.set(e.was ?? e.unit, e.unit);
  }
  return out;
}

/** How many lessons the child knows now, for the grown-up's reward. Counted as `lessonsEarned` does, so joining lessons doesn't move the child away from it. */
export function knownNow(events: TutorEvent[], curriculum: Curriculum): number {
  const mastery = computeMastery(events, curriculum);
  return [...lessonsEarned(events).values()].filter((u) => isSecureOrBetter(mastery.get(findUnit(curriculum, u)?.id ?? u))).length;
}

/** Fold the event log into a mastery state per unit. Pure: same events in → same mastery out. */
export function computeMastery(events: TutorEvent[], curriculum: Curriculum): Map<UnitId, Mastery> {
  const out = new Map<UnitId, Mastery>();
  for (const u of curriculum.units) {
    out.set(u.id, { unit: u.id, state: "unknown", revisitPasses: 0, quizFails: 0, misconceptions: {} });
  }
  const sorted = [...events].sort((a, b) => a.at - b.at);
  for (const e of sorted) {
    if (e.type === "topic_checked" || e.type === "journey_finished") {
      // One wrong answer isn't forgetting. Ask again soon: the mixed review decides, with its second question.
      for (const id of e.revisit) {
        const unit = findUnit(curriculum, id);
        const m = unit && out.get(unit.id);
        if (!m || !isSecureOrBetter(m) || m.nextReview === undefined) continue;
        m.nextReview = Math.min(m.nextReview, e.at + masteryRule(unit).revisitAfterDays * DAY);
      }
      continue;
    }
    if (!("unit" in e)) continue;
    const unit = findUnit(curriculum, e.unit); // also accepts old ids via curriculum.aliases
    const m = unit && out.get(unit.id);
    if (!unit || !m) continue;
    const rule = masteryRule(unit);

    if (e.type === "placement_result") {
      if (e.outcome === "gap" && !isSecureOrBetter(m)) m.gap = true;
      continue;
    }
    if (e.type === "item_answered" && !e.correct && e.misconception) {
      m.misconceptions[e.misconception] = (m.misconceptions[e.misconception] ?? 0) + 1;
    }
    if (e.type !== "stage_result") continue;

    const secure = (at: number) => {
      m.revisitPasses = 0; // newly learnt, or learnt again after forgetting: the gaps start from the shortest
      m.gap = undefined;
      m.state = "secure";
      m.securedAt = at;
      m.nextReview = at + rule.revisitAfterDays * DAY;
    };

    switch (e.stage) {
      case "check":
        if (e.outcome === "known") secure(e.at);
        if (e.outcome === "step_back") {
          // Nothing right on the probe: the prerequisites probably aren't really there.
          for (const p0 of e.stepBackTo ?? unit.prereqs) {
            const p = findUnit(curriculum, p0)?.id ?? p0;
            const pm = out.get(p);
            if (pm && isSecureOrBetter(pm)) {
              pm.state = "needs_review";
              pm.nextReview = undefined;
            } else if (pm && pm.state === "unknown") {
              pm.gap = true; // assumed known from an earlier year, but evidently not: teach it
            }
          }
        }
        break;
      case "teach":
        m.taughtAt ??= e.at;
        if (m.state === "unknown") m.state = "learning";
        break;
      case "quiz":
        if (e.outcome === "pass") secure(e.at);
        else {
          m.quizFails += 1;
          if (m.state !== "learnt") m.state = "learning";
        }
        break;
      case "revisit":
        m.lastRevisitAt = e.at;
        m.lastRevisitPassed = e.outcome === "pass";
        if (e.outcome === "pass") {
          m.state = "learnt";
          m.learntAt ??= e.at;
          const days = SPACING_DAYS[Math.min(m.revisitPasses, SPACING_DAYS.length - 1)];
          m.revisitPasses += 1;
          m.nextReview = e.at + days * DAY;
        } else {
          m.state = "needs_review";
          m.nextReview = undefined; // relearned via the planner, not re-checked
        }
        break;
      case "practise":
      case "reflect":
        break; // neither is evidence of mastery
    }
  }
  return out;
}
