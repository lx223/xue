// Who the plan is for: the child's school year and the subjects switched on in the child flow.
// Year-qualified scheduling: a Year 2 child is offered Year 2 content; earlier years only where a gap was found
// (placement or a step back); later years only once everything taught up to that year is secure.
import { YEARS, yearRank } from "../curriculum/ids";
import { unitsInOrder } from "../curriculum/graph";
import type { Curriculum, Unit, UnitId } from "../curriculum/types";
import { isSecureOrBetter, type Mastery } from "../learner/mastery";

export interface LearnerScope {
  year: string; // "R", "Y1" … "Y13"
  subjects: string[]; // e.g. ["MA", "EN"]
}

export const DEFAULT_YEAR = "Y2";

/** Year rank of a unit for this child: a unit a later year reuses (SPEC same_as_year, e.g. EN Y13 = Y12) counts at that year. */
export function unitRankFor(c: Curriculum, u: Unit, childYear: string): number {
  const ref = c.yearRefs?.find((r) => r.subject === u.subject && r.year === childYear && r.refs.includes(u.id));
  return ref ? yearRank(childYear) : yearRank(u.year);
}

/** The school year after this one, or the last. */
export const nextYear = (year: string): string => YEARS[Math.min(yearRank(year) + 1, YEARS.length - 1)];

/**
 * Taught units of the child's year, in teaching order. Past primary school, a subject with nothing for that year yet
 * gives its nearest earlier year instead. In primary school it gives nothing: a Year 5 child shouldn't be handed
 * Reception reading because Year 5 isn't written yet.
 */
export function yearUnits(c: Curriculum, scope: LearnerScope, teachable: (id: UnitId) => boolean): Unit[] {
  const taught = unitsInOrder(c).filter((u) => scope.subjects.includes(u.subject) && teachable(u.id));
  const childRank = yearRank(scope.year);
  const rankOf = new Map<string, number>(scope.subjects.map((s) => [s, childRank]));
  if (childRank > yearRank("Y6"))
    for (const s of scope.subjects) {
      const ranks = taught.filter((u) => u.subject === s).map((u) => unitRankFor(c, u, scope.year));
      rankOf.set(s, Math.max(...ranks.filter((r) => r <= childRank)));
    }
  return taught.filter((u) => unitRankFor(c, u, scope.year) === rankOf.get(u.subject));
}

/**
 * Highest year rank this child may be offered new content from, per subject. Starts at their school year and
 * moves up one year at a time once every taught unit up to it is secure (or assumed known below their year).
 */
export function yearCeilings(
  c: Curriculum,
  mastery: Map<UnitId, Mastery>,
  scope: LearnerScope,
  teachable: (id: UnitId) => boolean,
): Record<string, number> {
  const childRank = yearRank(scope.year);
  const out: Record<string, number> = {};
  for (const subject of scope.subjects) {
    const units = c.units.filter((u) => u.subject === subject && teachable(u.id));
    let ceiling = childRank;
    for (;;) {
      const done = units
        .filter((u) => unitRankFor(c, u, scope.year) <= ceiling)
        .every((u) => {
          const m = mastery.get(u.id);
          return isSecureOrBetter(m) || (unitRankFor(c, u, scope.year) < childRank && m?.state === "unknown" && !m.gap);
        });
      const more = units.some((u) => unitRankFor(c, u, scope.year) > ceiling);
      if (!done || !more) break;
      ceiling++;
    }
    out[subject] = ceiling;
  }
  return out;
}

/** Below the child's year, never started and not flagged as a gap: treated as already known. */
export function assumedKnown(c: Curriculum, u: Unit, m: Mastery | undefined, scope: LearnerScope): boolean {
  return unitRankFor(c, u, scope.year) < yearRank(scope.year) && (!m || (m.state === "unknown" && !m.gap));
}
