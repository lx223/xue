// Where a child is on each outcome of the curriculum, for Grown-ups → Progress.
import { describe, expect, it } from "vitest";
import type { Curriculum } from "../src/core/curriculum/types";
import type { TutorEvent } from "../src/core/events/types";
import { type OutcomeLessons, outcomeReport, type SubjectOutcomes, yearsOf } from "../src/core/outcomes/outcomes";

interface Source { sections: { years: string[]; statements: { id: string; parts?: { id: string }[] }[] }[] }
const SOURCES = Object.values(import.meta.glob("../curriculum/sources/*.json", { eager: true, import: "default" })) as Source[];

const none: Curriculum = { objectives: [], units: [] };
const subject: SubjectOutcomes = {
  subject: "SC",
  title: "Science",
  subSubjects: [{ code: "BIO", title: "Biology", strands: [{ code: "ECO", title: "Ecosystems", outcomes: [
    { id: "SC.ECO.1", text: "a", sources: ["EY:SC.NW.1", "14:SC.Y1.PL.1"] },
    { id: "SC.ECO.2", text: "b", sources: ["28:SC.Y3-6.ECO.1"] },
  ] }] }],
  strands: [{ code: "TWS", title: "Working scientifically", subStrands: [{ code: "ATT", title: "Attitudes", topics: [{ code: "ATT-ASK", title: "Asking", outcomes: [
    { id: "SC.ATT.1", text: "c", sources: ["14:SC.Y1-2.WS.1"], revisits: ["SC.ECO.1"] },
  ] }] }] }],
};
const [A, B] = ["SC.Y1.PL.1.k1", "SC.Y6.PL.1.k1"];
const lessons: OutcomeLessons = { subject: "SC", lessons: { [A]: ["SC.ECO.1"], [B]: ["SC.ECO.1", "SC.ATT.1"] }, partly: { "SC.ATT.1": "why" } };

const quiz = (unit: string, at: number) => ({ type: "stage_result", stage: "quiz", outcome: "pass", unit, id: `${at}`, at }) as unknown as TutorEvent;
const forgot = (unit: string, at: number) => ({ type: "stage_result", stage: "revisit", outcome: "fail", unit, id: `${at}`, at }) as unknown as TutorEvent;
const states = (events: TutorEvent[]) =>
  Object.fromEntries(outcomeReport(subject, lessons, events, none).flatMap((g) => g.outcomes.map((o) => [o.id, o.state])));

describe("outcome report", () => {
  it("keeps the code of each group of outcomes and the titles above it, down to the topic", () => {
    expect(outcomeReport(subject, lessons, [], none).map((g) => [g.code, ...g.path])).toEqual([
      ["ECO", "Biology", "Ecosystems"],
      ["ATT-ASK", "Working scientifically", "Attitudes", "Asking"],
    ]);
  });

  it("names the outcomes that one goes over again in words", () => {
    expect(outcomeReport(subject, lessons, [], none).flatMap((g) => g.outcomes.map((o) => o.revisits))).toEqual([[], [], ["a"]]);
  });

  it("follows the lessons that teach an outcome, loaded or not", () => {
    expect(states([])).toEqual({ "SC.ECO.1": "unknown", "SC.ECO.2": "none", "SC.ATT.1": "unknown" });
    expect(states([quiz(A, 1)])).toEqual({ "SC.ECO.1": "learning", "SC.ECO.2": "none", "SC.ATT.1": "unknown" });
    expect(states([quiz(A, 1), quiz(B, 2)])).toEqual({ "SC.ECO.1": "learnt", "SC.ECO.2": "none", "SC.ATT.1": "part" });
    expect(states([quiz(A, 1), quiz(B, 2), forgot(A, 3)])["SC.ECO.1"]).toBe("needs_review");
  });

  it("counts them", () => {
    const [bio, tws] = outcomeReport(subject, lessons, [quiz(A, 1), quiz(B, 2)], none);
    expect(bio.tally).toEqual({ total: 2, learnt: 1, started: 0, noLesson: 1 });
    expect(tws.tally).toEqual({ total: 1, learnt: 0, started: 1, noLesson: 0 });
    expect(bio.outcomes[0]).toMatchObject({ lessons: 2, toLearn: [], years: ["R", "Y1"], only: undefined });
    expect(bio.outcomes[1]).toMatchObject({ years: ["Y3", "Y4", "Y5", "Y6"], only: "draft" });
  });

  it("reads the years of every official statement from its id", () => {
    for (const x of SOURCES.flatMap((s) => s.sections))
      for (const { id } of x.statements.flatMap((s) => [s, ...(s.parts ?? [])])) expect(yearsOf(id), id).toEqual(x.years);
  });
});
