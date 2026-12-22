import type { Candidate, Eligible, Review } from "./planner";

export interface SessionPlan {
  reviews: Review[]; // the mixed review: one question from each
  main?: Candidate; // the one thing to learn today
  options: Candidate[]; // what the child may be offered a choice between (≤ 2)
}

/** A picker chooses within the eligible set. Swap for an agent-backed picker later; same interface. */
export interface Picker {
  plan(e: Eligible): SessionPlan;
}

/** Enough to keep up with a new unit every weekday (tests/mixed-review.test.ts); with four, re-checks pile up. */
export const MAX_REVIEWS_PER_SESSION = 6;

export const rulesPicker: Picker = {
  plan(e) {
    return {
      reviews: e.reviews.slice(0, MAX_REVIEWS_PER_SESSION),
      main: e.learn[0],
      options: e.learn.slice(0, 2),
    };
  },
};

/** Guard for any picker (e.g. an agent): its choice must come from the eligible set. */
export function validatePlan(plan: SessionPlan, e: Eligible): boolean {
  const { main } = plan;
  return (
    plan.reviews.every((r) => e.reviews.some((x) => x.unit === r.unit)) &&
    (!main || e.learn.some((x) => x.unit === main.unit && x.flow === main.flow))
  );
}
