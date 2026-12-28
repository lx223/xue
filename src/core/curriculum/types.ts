// Curriculum layer: pure data types. Nothing here knows about UI, content or learners.
// The graph is built from knowledge-point files (research/knowledge-points/SPEC.md) by ./kp.ts.
import type { Journey, Storyline } from "../journeys/types";
import type { Interaction, Representation } from "./vocab";

/** Representation tag (SPEC representations vocabulary, e.g. "base-10", "place-value-chart", "symbols"). */
export type Rep = Representation;

export type ObjectiveId = string; // e.g. "MA.Y2.NPV.2"
export type UnitId = string; // a knowledge-point id, e.g. "MA.Y2.NPV.2.k1"

export interface Objective {
  id: ObjectiveId;
  subject: string; // "MA" | "EN" | "SC" | "CO"
  year: string; // "R", "Y1" … "Y13"
  strand: string; // e.g. "NPV"
  statement: string; // statutory text (verbatim where the map has it) or paraphrase
  source: string;
  statutory: boolean;
  legacyId?: string; // e.g. "Y2.NPV.2"
}

export interface MasteryRule {
  checkItems: number; // items in the up-front probe
  quizItems: number;
  quizPass: number; // correct needed to be "secure"
  minReps: number; // distinct representations among correct quiz answers
  revisitAfterDays: number; // first spaced re-check
}

/** A teachable unit = one knowledge point. */
export interface Unit {
  id: UnitId;
  objective: ObjectiveId;
  subject: string;
  year: string;
  strand: string;
  order: number; // global teaching order: year, then subject, then journey order (file order without journeys)
  title: string; // short, child-friendly (pack meta may override the map's title)
  goal: string; // the knowledge point's description
  prereqs: UnitId[]; // resolvable within the loaded graph
  prereqsMaybe?: UnitId[]; // doubtful edges from the map; not enforced
  externalPrereqs?: UnitId[]; // edges to knowledge points not loaded (other years/files); not enforced
  representations: Rep[];
  interactions: Interaction[];
  band?: number; // difficulty_band 1–3 within the objective
  ncOnly?: boolean; // map source "nc-only": an NC statement with no `refs`
  schoolStep?: string; // the school step this matches, in our own words (never a publisher's small-step title)
  mastery?: Partial<MasteryRule>;
}

export interface Curriculum {
  objectives: Objective[];
  units: Unit[];
  /** Old unit ids → current ids (renamed or legacy). Used to migrate stored progress. */
  aliases?: Record<string, UnitId>;
  /** Lessons joined into journeys, in teaching order (src/core/journeys). A lesson with no journey is taught after them. */
  journeys?: Journey[];
  /** Stories across subjects. They borrow lessons, and don't change the teaching order. */
  storylines?: Storyline[];
  /** Years that reuse another year's knowledge points (SPEC same_as_year), e.g. EN Y13 = EN Y12. */
  yearRefs?: { subject: string; year: string; sameAsYear: string; refs: UnitId[] }[];
}

export const DEFAULT_MASTERY: MasteryRule = {
  checkItems: 3,
  quizItems: 5,
  quizPass: 4,
  minReps: 2,
  revisitAfterDays: 2,
};

export function masteryRule(unit: Unit): MasteryRule {
  return { ...DEFAULT_MASTERY, ...unit.mastery };
}
