// The subject curriculum (curriculum/*.json) with how far a child is on each outcome, worked out from the lessons that teach it.
import { parseId, YEARS, yearRank } from "../curriculum/ids";
import { findUnit } from "../curriculum/graph";
import type { Curriculum, Unit, UnitId } from "../curriculum/types";
import type { TutorEvent } from "../events/types";
import { computeMastery, isSecureOrBetter, type MasteryState } from "../learner/mastery";

export interface Outcome {
  id: string;
  text: string;
  /** Ids of the official statements behind it, such as "14:MA.Y2.MD.1". */
  sources: string[];
  /** Earlier outcomes that this one goes over again. */
  revisits?: string[];
}

/** A sub-subject, strand, sub-strand or topic. */
export interface OutcomeNode {
  code: string;
  title: string;
  subSubjects?: OutcomeNode[];
  strands?: OutcomeNode[];
  subStrands?: OutcomeNode[];
  topics?: OutcomeNode[];
  outcomes?: Outcome[];
}

export interface SubjectOutcomes extends Omit<OutcomeNode, "code"> {
  subject: string;
}

/** curriculum/lessons/<subject>.json */
export interface OutcomeLessons {
  subject: string;
  /** The outcomes that each lesson teaches. */
  lessons: Record<UnitId, string[]>;
  /** Outcomes that the lessons cover only in part, with the reason. */
  partly: Record<string, string>;
}

/** `part`: every lesson is learnt, but they cover only part of the outcome. `none`: no lesson teaches it yet. */
export type OutcomeState = "none" | "unknown" | "learning" | "needs_review" | "part" | "learnt";

/** Begun, and not all learnt. */
export const STARTED: OutcomeState[] = ["learning", "needs_review", "part"];

export interface OutcomeReport {
  id: string;
  text: string;
  state: OutcomeState;
  lessons: number;
  /** The lessons that teach it and aren't learnt yet, in the order of the file. */
  toLearn: UnitId[];
  /** What Pip leaves out. */
  partly?: string;
  /** The school years it is usually taught in. A label only. */
  years: string[];
  /** Set when it is in only one version of the national curriculum. */
  only?: "current" | "draft";
  /** The words of the earlier outcomes that it goes over again. */
  revisits: string[];
}

export interface Tally {
  total: number;
  learnt: number;
  /** Outcomes in one of the STARTED states. */
  started: number;
  noLesson: number;
}

/** Outcomes that sit together, under the titles above them: ["Number and algebra", "Calculation", "Money"]. */
export interface OutcomeGroup {
  /** Of the strand, sub-strand or topic. */
  code: string;
  path: string[];
  outcomes: OutcomeReport[];
  tally: Tally;
}

/** Every outcome under a node, by the strand, sub-strand or topic it is in, in the order of the file. */
export function groupsOf(node: Omit<OutcomeNode, "code">, above: string[] = []): { code: string; path: string[]; outcomes: Outcome[] }[] {
  const below = [...(node.subSubjects ?? []), ...(node.strands ?? []), ...(node.subStrands ?? []), ...(node.topics ?? [])];
  return below.flatMap((n) => {
    const path = [...above, n.title];
    return [...(n.outcomes?.length ? [{ code: n.code, path, outcomes: n.outcomes }] : []), ...groupsOf(n, path)];
  });
}

/** The school years in a statement's id: "28:SC.Y3-6.ATT.1" is Y3 to Y6. Early years statements are for Reception. */
export function yearsOf(statement: string): string[] {
  if (statement.startsWith("EY:")) return ["R"];
  const [, from, to] = /^\d+:[A-Z]+\.(R|Y\d+)(?:-(\d+))?\./.exec(statement) ?? [];
  if (!from) return [];
  const last = to ? `Y${to}` : from;
  return YEARS.filter((y) => yearRank(y) >= yearRank(from) && yearRank(y) <= yearRank(last));
}

function versionOf(sources: string[]): OutcomeReport["only"] {
  if (sources.every((s) => s.startsWith("28:"))) return "draft";
  return sources.every((s) => s.startsWith("14:")) ? "current" : undefined;
}

/** How each of these lessons is going, whether or not it is loaded: the app loads only the years around the child's. */
function lessonStates(ids: UnitId[], events: TutorEvent[], curriculum: Curriculum): Map<UnitId, MasteryState> {
  const missing = ids.filter((id) => !findUnit(curriculum, id)).map(
    (id, i): Unit => ({
      id,
      objective: id.replace(/\.k\d+$/, ""),
      subject: parseId(id)?.subject ?? "",
      year: parseId(id)?.year ?? "",
      strand: parseId(id)?.strand ?? "",
      order: curriculum.units.length + i,
      title: id,
      goal: "",
      prereqs: [],
      representations: [],
      interactions: [],
    }),
  );
  const mastery = computeMastery(events, { ...curriculum, units: [...curriculum.units, ...missing] });
  return new Map(ids.map((id) => [id, mastery.get(id)?.state ?? "unknown"]));
}

function stateOf(states: MasteryState[], partly: boolean): OutcomeState {
  if (!states.length) return "none";
  if (states.includes("needs_review")) return "needs_review";
  if (states.every((state) => isSecureOrBetter({ state }))) return partly ? "part" : "learnt";
  return states.every((s) => s === "unknown") ? "unknown" : "learning";
}

export function tallyOf(outcomes: OutcomeReport[]): Tally {
  const count = (...states: OutcomeState[]) => outcomes.filter((o) => states.includes(o.state)).length;
  return { total: outcomes.length, learnt: count("learnt"), started: count(...STARTED), noLesson: count("none") };
}

/** Where the child is on every outcome of a subject. */
export function outcomeReport(subject: SubjectOutcomes, { lessons, partly }: OutcomeLessons, events: TutorEvent[], curriculum: Curriculum): OutcomeGroup[] {
  const states = lessonStates(Object.keys(lessons), events, curriculum);
  const teaching = new Map<string, { lesson: UnitId; state: MasteryState }[]>();
  for (const [lesson, ids] of Object.entries(lessons)) {
    for (const id of ids) teaching.set(id, [...(teaching.get(id) ?? []), { lesson, state: states.get(lesson) ?? "unknown" }]);
  }
  const groups = groupsOf(subject);
  const texts = new Map(groups.flatMap((g) => g.outcomes.map((o) => [o.id, o.text])));
  return groups.map(({ code, path, outcomes }) => {
    const reports = outcomes.map(({ id, text, sources, revisits = [] }): OutcomeReport => {
      const own = teaching.get(id) ?? [];
      const years = new Set(sources.flatMap(yearsOf));
      return {
        id,
        text,
        state: stateOf(own.map((l) => l.state), id in partly),
        lessons: own.length,
        toLearn: own.filter((l) => !isSecureOrBetter(l)).map((l) => l.lesson),
        partly: partly[id],
        years: YEARS.filter((y) => years.has(y)),
        only: versionOf(sources),
        revisits: revisits.map((r) => texts.get(r) ?? r),
      };
    });
    return { code, path, outcomes: reports, tally: tallyOf(reports) };
  });
}
