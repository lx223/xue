// More than one subject: whose turn it is, what each year offers, and which subjects the quick check covers.
import { loadKnowledgePoints, type KnowledgePointFile } from "../src/core/curriculum/kp";
import { MemoryEventLog } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import type { Curriculum } from "../src/core/curriculum/types";
import { computeMastery } from "../src/core/learner/mastery";
import { eligible, LESSONS_PER_TURN, nextUp, suggestedSubject, takeTurns } from "../src/core/planner/planner";
import { subjectProgress, yearUnits, type LearnerScope } from "../src/core/planner/scope";
import { placementScope } from "../src/core/session/placement";
import { DAY } from "../src/core/util/clock";
import { subjectsFor } from "../src/ui/services";

const file = (subject: string, year: string, lessons = 2): KnowledgePointFile => ({
  subject,
  year,
  source: "test",
  objectives: [
    {
      id: `${subject}.${year}.AA.1`,
      strand: "AA",
      statement_id: "s",
      statement_text: "t",
      knowledge_points: Array.from({ length: lessons }, (_, i) => `k${i + 1}`).map((k) => ({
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
/** A lesson Pip has taught. */
const taught = (unit: string, stage: "check" | "quiz" = "check", outcome = "known"): TutorEventBody[] => [{ type: "lesson_started", unit, flow: "learn" }, result(unit, stage, outcome)];
const scope = (year: string): LearnerScope => ({ year, subjects: ["MA", "EN", "SC"] });
const logOf = (...events: TutorEventBody[]) => {
  const log = new MemoryEventLog();
  events.forEach((e, i) => log.append(e, i + 1));
  return log.all();
};
const result = (unit: string, stage: "check" | "quiz" | "revisit", outcome: string): TutorEventBody => ({ type: "stage_result", unit, stage, outcome });
/** What Pip would teach a Year 5 child, in order. */
const nextFrom = (c: Curriculum, events: TutorEventBody[]) => {
  const log = logOf(...events);
  const { learn } = eligible(c, computeMastery(log, c), 100, { scope: scope("Y5") });
  return takeTurns(learn, c, log, { scope: scope("Y5") }).map((x) => x.unit);
};
const next = (...events: TutorEventBody[]) => nextFrom(C, events);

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

describe("in the subject the child has opened", () => {
  const maths = file("MA", "Y5", 1);
  const science = file("SC", "Y5", 2);
  science.objectives[0].knowledge_points[0].prerequisites = ["MA.Y5.AA.1.k1"];
  const { curriculum } = loadKnowledgePoints([maths, science]);
  const inPlay = { scope: scope("Y5") };
  const lessons = (subject: string | undefined, ...events: TutorEventBody[]) => {
    const log = logOf(...events);
    return nextUp(curriculum, computeMastery(log, curriculum), log, 100, inPlay, subject).learn.map((x) => x.unit);
  };

  it("Pip only picks from that subject, starting with what doesn't wait for another one", () => {
    expect(lessons("MA")).toEqual(["MA.Y5.AA.1.k1"]);
    expect(lessons("SC")).toEqual(["SC.Y5.AA.1.k2"]);
  });

  it("a child who never opens the other subject isn't stuck", () => {
    expect(lessons(undefined, ...taught("SC.Y5.AA.1.k2"))).toEqual(["MA.Y5.AA.1.k1"]);
    expect(lessons("SC", ...taught("SC.Y5.AA.1.k2"))).toEqual(["SC.Y5.AA.1.k1"]);
  });

  it("only asks again about lessons of that subject", () => {
    const log = logOf(...taught("MA.Y5.AA.1.k1"), ...taught("SC.Y5.AA.1.k2"));
    const due = (subject?: string) => nextUp(curriculum, computeMastery(log, curriculum), log, 10 * DAY, inPlay, subject).reviews.map((r) => r.unit);
    expect(due().sort()).toEqual(["MA.Y5.AA.1.k1", "SC.Y5.AA.1.k2"]);
    expect(due("SC")).toEqual(["SC.Y5.AA.1.k2"]);
  });

  it("Pip suggests the subject whose turn it is, and none once there is nothing left", () => {
    const suggested = (...events: TutorEventBody[]) => {
      const log = logOf(...events);
      return suggestedSubject(curriculum, computeMastery(log, curriculum), log, 100, inPlay);
    };
    expect(suggested()).toBe("MA");
    expect(suggested(...taught("MA.Y5.AA.1.k1"))).toBe("SC");
    expect(suggested(...taught("MA.Y5.AA.1.k1"), ...taught("SC.Y5.AA.1.k1"), ...taught("SC.Y5.AA.1.k2"))).toBeUndefined();
  });
});

describe("subjects take turns", () => {
  it("starts with maths, and keeps each subject's own order", () => {
    expect(next()).toEqual(["MA.Y5.AA.1.k1", "MA.Y5.AA.1.k2", "EN.Y5.AA.1.k1", "EN.Y5.AA.1.k2"]);
  });

  const FAILED_TURN = Array.from({ length: LESSONS_PER_TURN }, () => taught("MA.Y5.AA.1.k1", "quiz", "fail")).flat();

  it("moves on after a turn, even if the lessons didn't go well", () => {
    expect(next(...FAILED_TURN.slice(0, -2))[0]).toBe("MA.Y5.AA.1.k1");
    expect(next(...FAILED_TURN)[0]).toBe("EN.Y5.AA.1.k1");
    expect(next(...FAILED_TURN, ...taught("EN.Y5.AA.1.k1"), ...taught("EN.Y5.AA.1.k2"))[0]).toBe("MA.Y5.AA.1.k1");
  });

  it("puts a lesson that was forgotten first, and a re-check doesn't use up a turn", () => {
    const events = [...taught("MA.Y5.AA.1.k1"), ...taught("EN.Y5.AA.1.k1")];
    expect(next(...events, result("MA.Y5.AA.1.k1", "revisit", "pass"))[0]).toBe("EN.Y5.AA.1.k2");
    expect(next(...events, result("EN.Y5.AA.1.k1", "revisit", "fail"))[0]).toBe("EN.Y5.AA.1.k1");
  });

  describe("so that they all finish the year together", () => {
    const { curriculum } = loadKnowledgePoints([file("MA", "Y5", 18), file("EN", "Y5", 15), file("SC", "Y5", 6), file("SC", "Y6", 4), file("MA", "Y4", 1)]);
    /** The subject of each lesson, when Pip picks and every one goes well. */
    const picks = (lessons: number, ...events: TutorEventBody[]) =>
      Array.from({ length: lessons }, () => {
        const unit = nextFrom(curriculum, events)[0];
        events.push(...taught(unit));
        return unit;
      });

    it("a subject with more lessons gets more turns, but never two in a row while the others have some left", () => {
      const units = picks(39);
      const turns = units.filter((_, i) => i % LESSONS_PER_TURN === 0).map((u) => u.slice(0, 2));
      expect(turns).toEqual(["MA", "EN", "SC", "MA", "EN", "MA", "EN", "MA", "SC", "EN", "MA", "EN", "MA"]);
    });

    it("none starts the next year until they have all finished this one", () => {
      const years = picks(43).map((u) => u.slice(0, 5));
      expect(years.slice(0, 39).filter((y) => !y.endsWith("Y5"))).toEqual([]);
      expect(years.slice(39)).toEqual(Array(4).fill("SC.Y6"));
    });

    it("a gap from an earlier year is part of the child's own year", () => {
      const gap: TutorEventBody = { type: "placement_result", unit: "MA.Y4.AA.1.k1", outcome: "gap" };
      const progress = (...events: TutorEventBody[]) => subjectProgress(curriculum, computeMastery(logOf(...events), curriculum), scope("Y5"), () => true).get("MA");
      expect(picks(2, gap)).toEqual(["MA.Y4.AA.1.k1", "MA.Y5.AA.1.k1"]);
      expect(progress(gap, ...taught("MA.Y5.AA.1.k1"))).toEqual({ years: 0, share: 1 / 19 });
      expect(progress(gap, ...taught("MA.Y4.AA.1.k1"), ...taught("MA.Y5.AA.1.k1"))).toEqual({ years: 0, share: 2 / 19 });
    });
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

it("every subject that children are offered is on until a grown-up turns some off", () => {
  const sam = { name: "Sam", theme: "space" as const };
  expect(subjectsFor(sam)).toEqual(["MA", "EN", "SC"]);
  expect(subjectsFor({ ...sam, subjects: ["SC", "MA", "CO"] })).toEqual(["MA", "SC"]);
  expect(subjectsFor({ ...sam, subjects: ["CO"] })).toEqual(["MA", "EN", "SC"]); // hidden, and there must be something to learn
});
