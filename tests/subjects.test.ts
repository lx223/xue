// More than one subject: whose turn it is, what each year offers, and which subjects the quick check covers.
import { loadKnowledgePoints, type KnowledgePointFile } from "../src/core/curriculum/kp";
import { MemoryEventLog } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import { computeMastery } from "../src/core/learner/mastery";
import { eligible, takeTurns } from "../src/core/planner/planner";
import { yearUnits, type LearnerScope } from "../src/core/planner/scope";
import { placementScope } from "../src/core/session/placement";
import { subjectsFor } from "../src/ui/services";

const file = (subject: string, year: string): KnowledgePointFile => ({
  subject,
  year,
  source: "test",
  objectives: [
    {
      id: `${subject}.${year}.AA.1`,
      strand: "AA",
      statement_id: "s",
      statement_text: "t",
      knowledge_points: ["k1", "k2"].map((k) => ({
        id: `${subject}.${year}.AA.1.${k}`,
        title: k,
        description: k,
        prerequisites: [],
        interactions: ["single-choice"],
        representations: ["words"],
      })),
    },
  ],
});
const { curriculum: C } = loadKnowledgePoints([file("MA", "Y5"), file("EN", "Y5"), file("SC", "Y1")]);
const scope = (year: string): LearnerScope => ({ year, subjects: ["MA", "EN", "SC"] });
const logOf = (...events: TutorEventBody[]) => {
  const log = new MemoryEventLog();
  events.forEach((e, i) => log.append(e, i + 1));
  return log.all();
};
const result = (unit: string, stage: "check" | "quiz" | "revisit", outcome: string): TutorEventBody => ({ type: "stage_result", unit, stage, outcome });
const next = (...events: TutorEventBody[]) => {
  const log = logOf(...events);
  const { learn } = eligible(C, computeMastery(log, C), 100, { scope: scope("Y5") });
  return takeTurns(learn, C, log).map((x) => x.unit);
};

it("waits for a lesson in another subject only if the child is learning that subject", () => {
  const maths = file("MA", "Y5");
  const science = file("SC", "Y5");
  science.objectives[0].knowledge_points[0].prerequisites = ["MA.Y5.AA.1.k1"];
  const { curriculum } = loadKnowledgePoints([maths, science]);
  const ready = (subjects: string[]) =>
    eligible(curriculum, computeMastery([], curriculum), 100, { scope: { year: "Y5", subjects } }).learn.map((x) => x.unit);
  expect(ready(["MA", "SC"])).not.toContain("SC.Y5.AA.1.k1");
  expect(ready(["SC"])).toContain("SC.Y5.AA.1.k1");
});

describe("subjects take turns", () => {
  it("starts with maths, and keeps each subject's own order", () => {
    expect(next()).toEqual(["MA.Y5.AA.1.k1", "MA.Y5.AA.1.k2", "EN.Y5.AA.1.k1", "EN.Y5.AA.1.k2"]);
  });

  it("moves on to the subject taught longest ago, whether or not the lesson went well", () => {
    expect(next(result("MA.Y5.AA.1.k1", "check", "known"))[0]).toBe("EN.Y5.AA.1.k1");
    expect(next(result("MA.Y5.AA.1.k1", "quiz", "fail"))[0]).toBe("EN.Y5.AA.1.k1");
    expect(next(result("MA.Y5.AA.1.k1", "check", "known"), result("EN.Y5.AA.1.k1", "check", "known"))[0]).toBe("MA.Y5.AA.1.k2");
  });

  it("puts a lesson that was forgotten first, and a re-check doesn't use up a turn", () => {
    const events = [result("MA.Y5.AA.1.k1", "check", "known"), result("EN.Y5.AA.1.k1", "check", "known")];
    expect(next(...events, result("EN.Y5.AA.1.k1", "revisit", "fail"))).toEqual(["EN.Y5.AA.1.k1", "MA.Y5.AA.1.k2", "EN.Y5.AA.1.k2"]);
  });
});

describe("a year with nothing written yet in a subject", () => {
  const subjects = (year: string) => [...new Set(yearUnits(C, scope(year), () => true).map((u) => u.id.slice(0, 5)))];

  it("leaves the subject out for a primary child, instead of offering much younger lessons", () => {
    expect(subjects("Y5")).toEqual(["MA.Y5", "EN.Y5"]);
    expect(subjects("Y1")).toEqual(["SC.Y1"]);
  });

  it("falls back to each subject's nearest earlier year after primary school", () => {
    expect(subjects("Y8").sort()).toEqual(["EN.Y5", "MA.Y5", "SC.Y1"]);
  });
});

it("the quick check covers maths only", () => {
  expect(placementScope(scope("Y5"))).toEqual({ year: "Y5", subjects: ["MA"] });
});

it("every subject is on until a grown-up turns some off", () => {
  const sam = { name: "Sam", theme: "space" as const };
  expect(subjectsFor(sam)).toEqual(["MA", "EN", "SC", "CO"]);
  expect(subjectsFor({ ...sam, subjects: ["CO", "MA"] })).toEqual(["MA", "CO"]);
});
