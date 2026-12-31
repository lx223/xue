import type { Curriculum, Unit, UnitId } from "../curriculum/types";
import type { TutorEvent } from "../events/types";
import { SUBJECTS, yearRank } from "../curriculum/ids";
import { effectivePrereqs, findUnit, unitsInOrder } from "../curriculum/graph";
import { placeOf } from "../journeys/journeys";
import { assumedKnown, subjectProgress, unitRankFor, yearCeilings, type LearnerScope } from "./scope";
import type { Mastery } from "../learner/mastery";
import { computeMastery, isSecureOrBetter } from "../learner/mastery";

export type FlowName = "learn" | "relearn" | "again" | "practise";

export interface Candidate {
  unit: UnitId;
  flow: FlowName;
  reason: string;
}

/** A spaced re-check that is due. */
export interface Review {
  unit: UnitId;
  dueAt: number;
}

export interface Eligible {
  reviews: Review[]; // most overdue first
  learn: Candidate[]; // relearn (failed re-check) first, then new units whose prereqs are secure
  /** Units that would be up next but have no content yet — skipped, reported for grown-ups/authors. */
  noContent: UnitId[];
}

export interface EligibleOptions {
  /** Whether a unit has content that can run (a valid pack). Default: everything is teachable. */
  teachable?: (unit: UnitId) => boolean;
  /** The child's year and enabled subjects. Without it, every year and subject is in play (tests, tools). */
  scope?: LearnerScope;
}

/**
 * The flow for a unit the child picked. Any unit with content may be picked, ready or not. One they have already
 * learnt is taught and practised again without a quiz, so picking it can't undo its mastery or move its re-check.
 */
export function chosenCandidate(unit: UnitId, m: Mastery | undefined): Candidate {
  const flow = isSecureOrBetter(m) ? "again" : m?.state === "needs_review" ? "relearn" : "learn";
  return { unit, flow, reason: "chosen by the child" };
}

/** New lessons Pip teaches in one subject before moving to the next, so that a journey isn't broken up. */
export const LESSONS_PER_TURN = 3;

/**
 * Subjects take turns, so that they all finish the school year at about the same time. A turn is a few lessons, and a subject
 * keeps its turn while just one lesson of its journey is left. Then it goes to the subject with the smallest share of its
 * year learnt, other than the one that just had it. A subject that has finished the year waits for the others before it
 * goes on to the next one. Lessons to teach again after a failed re-check still go first. Within a subject, the journey the
 * child is on goes before the others, and gaps from earlier years before that.
 * The chapters of a storyline are nobody's turn, and don't change which journey the child is on.
 */
export function takeTurns(learn: Candidate[], c: Curriculum, events: TutorEvent[], opts: EligibleOptions = {}): Candidate[] {
  const lastNew = new Map<string, UnitId>(); // the last new lesson in each subject
  let turn: { subject: string; lessons: number } | undefined;
  for (const e of events) {
    if (e.type !== "lesson_started" || e.flow !== "learn" || e.storyline) continue;
    const u = findUnit(c, e.unit);
    if (!u) continue;
    turn = { subject: u.subject, lessons: turn?.subject === u.subject ? turn.lessons + 1 : 1 };
    lastNew.set(u.subject, u.id);
  }
  const mastery = computeMastery(events, c);
  const progress = subjectProgress(c, mastery, opts.scope, opts.teachable ?? (() => true));
  const units = new Map(learn.map((x) => [x.unit, findUnit(c, x.unit)!]));
  const current = (u: Unit) => {
    const last = lastNew.get(u.subject);
    const journey = last && placeOf(c, last)?.journey;
    return !!journey && placeOf(c, u.id)?.journey === journey;
  };
  const oneLeft = (subject: string) => {
    const journey = placeOf(c, lastNew.get(subject)!)?.journey;
    return journey?.lessons.filter((l) => !isSecureOrBetter(mastery.get(l.unit))).length === 1;
  };
  const keepsTurn = !!turn && (turn.lessons < LESSONS_PER_TURN || (turn.lessons === LESSONS_PER_TURN && oneLeft(turn.subject)));
  const subjects = Object.keys(SUBJECTS);
  const key = (x: Candidate): number[] => {
    const u = units.get(x.unit)!;
    if (x.flow === "relearn") return [0];
    const { years, share } = progress.get(u.subject)!;
    const place = u.subject !== turn?.subject ? 1 : keepsTurn ? 0 : 2;
    return [1, years, place, share, subjects.indexOf(u.subject), yearRank(u.year), current(u) ? 0 : 1];
  };
  return learn
    .map((x, i) => ({ x, key: [...key(x), i] }))
    .sort((a, b) => a.key.map((k, i) => k - b.key[i]).find((d) => d) ?? 0)
    .map(({ x }) => x);
}

/**
 * Rules decide what is allowed. Pickers may only choose from this set.
 * Prereqs count as met once "secure" (quiz passed): waiting for the delayed re-check would stall progress.
 * A prereq in a subject the child isn't learning in Pip counts as met too.
 * Units without content are skipped; a prereq without content is seen through to its own prereqs.
 */
export function eligible(c: Curriculum, mastery: Map<UnitId, Mastery>, now: number, opts: EligibleOptions = {}): Eligible {
  const teachable = opts.teachable ?? (() => true);
  const reviews: Review[] = [];
  const relearn: Candidate[] = [];
  const learn: Candidate[] = [];
  const noContent: UnitId[] = [];
  const scope = opts.scope;
  const ceilings = scope ? yearCeilings(c, mastery, scope, teachable) : undefined;
  const met = (p: UnitId) => {
    const pm = mastery.get(p);
    if (isSecureOrBetter(pm)) return true;
    const pu = scope && findUnit(c, p);
    // A subject the child isn't learning here is learnt elsewhere: a science lesson can't wait for maths that never comes.
    return !!pu && (!scope.subjects.includes(pu.subject) || assumedKnown(c, pu, pm, scope));
  };
  for (const u of unitsInOrder(c)) {
    const m = mastery.get(u.id);
    if (!m) continue;
    if (scope) {
      if (!scope.subjects.includes(u.subject)) continue;
      // Earlier years: only gaps and things already started. Later years: only up to the ceiling.
      const below = assumedKnown(c, u, m, scope);
      if (below) continue;
      if (unitRankFor(c, u, scope.year) > (ceilings![u.subject] ?? -1) && !isSecureOrBetter(m) && m.state === "unknown") continue;
    }
    const canTeach = teachable(u.id);
    if (isSecureOrBetter(m)) {
      if (canTeach && m.nextReview !== undefined && m.nextReview <= now) {
        reviews.push({ unit: u.id, dueAt: m.nextReview });
      }
      continue;
    }
    const ready = effectivePrereqs(c, u, teachable).every(met);
    if (!canTeach) {
      if (ready) noContent.push(u.id);
      continue;
    }
    if (m.state === "needs_review") {
      relearn.push({ unit: u.id, flow: "relearn", reason: "forgot at re-check" });
      continue;
    }
    if (ready) learn.push({ unit: u.id, flow: "learn", reason: m.state === "learning" ? "in progress" : "next up" });
  }
  reviews.sort((a, b) => a.dueAt - b.dueAt);
  return { reviews, learn: [...relearn, ...learn], noContent };
}

/**
 * What is due and what to learn next, best first: in every subject, or in the one the child has opened. A lesson there that
 * waits for one in another subject comes after the rest, but the child is never told to go and learn something else first.
 */
export function nextUp(c: Curriculum, mastery: Map<UnitId, Mastery>, events: TutorEvent[], now: number, opts: EligibleOptions, subject?: string): Eligible {
  const inTurn = (e: Eligible, o: EligibleOptions): Eligible => ({ ...e, learn: takeTurns(e.learn, c, events, o) });
  const all = eligible(c, mastery, now, opts);
  if (!subject) return inTurn(all, opts);
  const here = ({ unit }: { unit: UnitId }) => findUnit(c, unit)!.subject === subject;
  const inSubject = { reviews: all.reviews.filter(here), learn: all.learn.filter(here), noContent: all.noContent.filter((unit) => here({ unit })) };
  if (inSubject.learn.length || !opts.scope) return inTurn(inSubject, opts);
  const alone = { ...opts, scope: { ...opts.scope, subjects: [subject] } }; // other subjects count as learnt elsewhere
  return inTurn(eligible(c, mastery, now, alone), alone);
}

/** The subject Pip would go on with: the one whose turn it is, or with something to learn again. */
export function suggestedSubject(c: Curriculum, mastery: Map<UnitId, Mastery>, events: TutorEvent[], now: number, opts: EligibleOptions): string | undefined {
  const [next] = nextUp(c, mastery, events, now, opts).learn;
  return next && findUnit(c, next.unit)!.subject;
}
