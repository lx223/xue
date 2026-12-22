import type { Candidate, Eligible } from "./planner";

export interface SessionPlan {
  reviews: Candidate[]; // warm-up re-checks
  main?: Candidate; // the one thing to learn today
  options: Candidate[]; // what the child may be offered a choice between (≤ 2)
}

/** A picker chooses within the eligible set. Swap for an agent-backed picker later; same interface. */
export interface Picker {
  plan(e: Eligible): SessionPlan;
}

export const MAX_REVIEWS_PER_SESSION = 2;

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
  const ok = (c: Candidate, pool: Candidate[]) => pool.some((p) => p.unit === c.unit && p.flow === c.flow);
  return plan.reviews.every((r) => ok(r, e.reviews)) && (!plan.main || ok(plan.main, e.learn));
}
