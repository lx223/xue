// How well each times-table fact is remembered, folded from the event log like unit mastery.
// A fact climbs one step only when it is still known after a gap, so answering it ten times in one day can't fake it.
import type { TutorEvent } from "../events/types";
import { DAY } from "../util/clock";
import { ALL_FACTS, type Fact, factKey, LEARN_ORDER, tableFacts } from "./facts";

/** Days until a fact comes back, by step: the same gaps the lessons use. */
export const GAP_DAYS = [2, 7, 21, 60];
/** Right answers needed, from the first meeting, before a fact counts as learnt. */
const HITS_TO_LEARN = 2;
/** Steps climbed before a fact is "strong": learnt, then still known after 2 days and again after 7. */
const STRONG_LEVEL = 3;

export interface FactMemory {
  /** 0 = met but not learnt yet; 1–4 = steps climbed (see GAP_DAYS). */
  level: number;
  /** Right answers in a row while at level 0. */
  hits: number;
  /** When to ask again. Unset at level 0: ask in the next round. */
  nextReview?: number;
  lastAt: number;
  /** When it was first learnt. Kept even if the fact is forgotten later. */
  learntAt?: number;
  /** Questions missed at the first try, ever. */
  misses: number;
}

export type FactMemories = Map<string, FactMemory>;
export type FactState = "new" | "learning" | "growing" | "strong";

/** Pure: same events in, same memories out. */
export function computeFacts(events: TutorEvent[]): FactMemories {
  const out: FactMemories = new Map();
  for (const e of [...events].sort((x, y) => x.at - y.at)) {
    if (e.type !== "fact_answered") continue;
    const key = factKey(e);
    const m = out.get(key) ?? { level: 0, hits: 0, lastAt: e.at, misses: 0 };
    out.set(key, m);
    m.lastAt = e.at;

    if (e.attempt === 1 && e.correct) {
      if (m.level === 0) {
        m.hits += 1;
        if (m.hits >= HITS_TO_LEARN) climb(m, e.at);
      } else if (isDue(m, e.at)) climb(m, e.at);
      // Right but not due yet: nice, but it says little about remembering, so the schedule stays as it is.
    } else if (e.attempt === 1) {
      m.misses += 1;
      m.hits = 0;
      if (m.level > 0) m.nextReview = e.at;
    } else if (e.correct) {
      // Got there with a hint: keep the step, but check again soon.
      if (m.level > 0) m.nextReview = e.at + GAP_DAYS[0] * DAY;
    } else {
      m.level = 0;
      m.hits = 0;
      m.nextReview = undefined;
    }
  }
  return out;
}

function climb(m: FactMemory, at: number) {
  m.level = Math.min(m.level + 1, GAP_DAYS.length);
  m.hits = 0;
  m.learntAt ??= at;
  m.nextReview = at + GAP_DAYS[m.level - 1] * DAY;
}

export const isDue = (m: FactMemory | undefined, now: number) => !!m && m.level > 0 && now >= (m.nextReview ?? 0);

export function factState(m: FactMemory | undefined): FactState {
  if (!m) return "new";
  if (m.level === 0) return "learning";
  return m.level >= STRONG_LEVEL ? "strong" : "growing";
}

export const isLearnt = (m: FactMemory | undefined) => !!m && m.level > 0;

/** How many facts of the n times table are learnt. */
export const learntInTable = (n: number, facts: FactMemories) => tableFacts(n).filter((f) => isLearnt(facts.get(factKey(f)))).length;

export type RoundPlan = { kind: "table"; table: number } | { kind: "mix" };

/** Enough facts are waiting for a mixed round to be worth it. */
const MIX_WHEN_DUE = 5;
/** Below this many met facts a mixed round would just repeat itself. */
export const MIX_MIN_MET = 5;

/** What Pip suggests next: remember older facts first when enough are due, otherwise carry on with the next table. */
export function nextUp(facts: FactMemories, now: number): RoundPlan {
  const due = ALL_FACTS.filter((f) => isDue(facts.get(factKey(f)), now)).length;
  if (due >= MIX_WHEN_DUE) return { kind: "mix" };
  const table = LEARN_ORDER.find((n) => tableFacts(n).some((f) => !isLearnt(facts.get(factKey(f)))));
  return table === undefined ? { kind: "mix" } : { kind: "table", table };
}

export interface TrickyFact extends Fact {
  misses: number;
}

export interface FactReport {
  total: number;
  learnt: number;
  strong: number;
  /** Not learnt right now and missed at least once, most missed first. */
  tricky: TrickyFact[];
}

export function factReport(facts: FactMemories): FactReport {
  const state = (f: Fact) => factState(facts.get(factKey(f)));
  const tricky = ALL_FACTS.map((f) => ({ ...f, misses: facts.get(factKey(f))?.misses ?? 0 }))
    .filter((f) => f.misses > 0 && state(f) === "learning")
    .sort((x, y) => y.misses - x.misses);
  return {
    total: ALL_FACTS.length,
    learnt: ALL_FACTS.filter((f) => isLearnt(facts.get(factKey(f)))).length,
    strong: ALL_FACTS.filter((f) => state(f) === "strong").length,
    tricky,
  };
}
