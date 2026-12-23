// Practice on its own, and topic checks: what they ask, and what they do (and don't do) to a child's progress.
import { loadCatalog } from "../src/catalog";
import { clean, type Send } from "../src/analytics/events";
import { createTracker } from "../src/analytics/tracker";
import { THEMES } from "../src/content";
import { LINES } from "../src/core/buddy/lines";
import { MemoryEventLog, observe } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import { computeMastery } from "../src/core/learner/mastery";
import { parentReport } from "../src/core/parent/summary";
import { rulesPicker } from "../src/core/planner/picker";
import { latestChecks, topicsFor } from "../src/core/planner/topics";
import { runPractice } from "../src/core/session/practice";
import { runTopicCheck, TOPIC_QUESTIONS } from "../src/core/session/topic-check";
import type { Step, StepResponse } from "../src/core/stages/types";
import { DAY, FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { alwaysRight, alwaysWrong, drive, type Policy } from "./helpers";

const { curriculum: C, packs } = await loadCatalog(["MA"]);
const scope = { year: "Y2", subjects: ["MA"] };
const teachable = (u: string) => packs[u] !== undefined;
const FRACTIONS = "MA.F"; // 8 lessons in Year 2
const ADDING = "MA.AS"; // 50

const known = (unit: string): TutorEventBody => ({ type: "stage_result", unit, stage: "check", outcome: "known" });

function child(seed = 1) {
  const sent: { name: string; details: object }[] = [];
  const send: Send = (name, details) => void sent.push({ name, details: clean(name, details)! });
  const log = observe(new MemoryEventLog(), createTracker(send, () => "Y2").onEvent);
  const clock = new FixedClock(0);
  const deps = { curriculum: C, packs, log, clock, rng: makeRng(seed), picker: rulesPicker, lines: LINES, child: { name: "Sam", theme: THEMES.space }, scope };
  const mastery = () => computeMastery(log.all(), C);
  const topic = (id: string) => topicsFor(C, mastery(), scope, teachable, clock.now()).find((t) => t.id === id)!;
  const learn = (id: string, lessons: number) => {
    const units = topic(id).units.slice(0, lessons).map((u) => u.id);
    for (const u of units) log.append(known(u), clock.now());
    return units;
  };
  return {
    log, clock, sent, mastery, topic, learn,
    practise: (unit: string, policy: Policy = alwaysRight) => drive(runPractice(deps, unit), policy),
    check: (id: string, policy: Policy = alwaysRight) => drive(runTopicCheck(deps, topic(id), "Y2"), policy),
    startCheck: (id: string) => runTopicCheck(deps, topic(id), "Y2"),
  };
}

type ItemStep = Extract<Step, { kind: "item" }>;
const items = (steps: Step[]) => steps.filter((s): s is ItemStep => s.kind === "item");

describe("just practise", () => {
  it("asks eight different questions on the lesson, getting harder, with no teaching or quiz", () => {
    const sam = child();
    const [unit] = sam.learn(FRACTIONS, 1);
    const { steps } = sam.practise(unit);
    const asked = items(steps);
    expect(asked).toHaveLength(8);
    expect(asked.every((s) => s.stage === "practise" && s.item.unit === unit)).toBe(true);
    expect(new Set(asked.map((s) => JSON.stringify([s.item.prompt, s.item.widget]))).size).toBe(8);
    expect(steps.some((s) => s.kind === "episode")).toBe(false);
  });

  it("gives a second try", () => {
    const sam = child();
    const [unit] = sam.learn(FRACTIONS, 1);
    expect(items(sam.practise(unit, alwaysWrong).steps).map((s) => s.attempt)).toEqual(Array(8).fill([1, 2]).flat());
  });

  it("leaves mastery and re-checks alone, however it goes, and doesn't ask the ones that are due", () => {
    const sam = child();
    const [unit, other] = sam.learn(FRACTIONS, 2);
    sam.clock.t = 3 * DAY;
    const before = sam.mastery();
    const { steps } = sam.practise(unit, alwaysWrong);
    expect(items(steps).some((s) => s.item.unit === other)).toBe(false);
    for (const u of [unit, other]) expect(sam.mastery().get(u)).toEqual({ ...before.get(u), misconceptions: expect.anything() });
  });

  it("is shared as practice", () => {
    const sam = child();
    const [unit] = sam.learn(FRACTIONS, 1);
    sam.practise(unit);
    expect(sam.sent.find((e) => e.name === "lesson_ended")!.details).toMatchObject({ lesson: unit, flow: "practise", picked_by: "child", result: "practised", practice_right: 8, practice_questions: 8 });
  });
});

describe("a topic check", () => {
  it("opens once four lessons are learnt", () => {
    const sam = child();
    expect(sam.topic(FRACTIONS).lessonsToCheck).toBe(4);
    sam.learn(FRACTIONS, 3);
    expect(sam.topic(FRACTIONS).lessonsToCheck).toBe(1);
    sam.learn(FRACTIONS, 4);
    expect(sam.topic(FRACTIONS).lessonsToCheck).toBe(0);
  });

  it("asks ten questions, only on lessons learnt, never two in a row on the same one", () => {
    const sam = child();
    const learnt = sam.learn(FRACTIONS, 4);
    const asked = items(sam.check(FRACTIONS).steps);
    expect(asked).toHaveLength(TOPIC_QUESTIONS);
    expect(asked.every((s) => s.stage === "topic" && s.attempt === 1)).toBe(true);
    const units = asked.map((s) => s.item.unit);
    expect(new Set(units)).toEqual(new Set(learnt));
    expect(units.every((u, i) => u !== units[i + 1])).toBe(true);
  });

  it("covers a big topic over a few checks", () => {
    const sam = child();
    const learnt = sam.learn(ADDING, 30);
    const asked = [1, 2, 3].flatMap((day) => {
      sam.clock.t = day;
      return items(sam.check(ADDING).steps).map((s) => s.item.unit);
    });
    expect([...asked].sort()).toEqual([...learnt].sort());
  });

  it("ends with the score and up to three lessons to practise, and grown-ups see them all", () => {
    const sam = child();
    const learnt = sam.learn(FRACTIONS, 8);
    const missed = learnt.slice(2, 6);
    const { steps } = sam.check(FRACTIONS, (item, n) => (missed.includes(item.unit) ? alwaysWrong : alwaysRight)(item, n));
    const wrong = items(steps).filter((s) => missed.includes(s.item.unit)).length;
    const results = steps.at(-1)!;
    expect(results).toMatchObject({ kind: "results", correct: 10 - wrong, total: 10 });
    expect(results.kind === "results" && results.revisit.map((r) => r.unit)).toEqual(missed.slice(0, 3));
    expect(latestChecks(sam.log.all())).toMatchObject([{ topic: FRACTIONS, year: "Y2", correct: 10 - wrong, total: 10, revisit: missed }]);

    const [report] = parentReport(sam.log.all(), C, packs, sam.clock.now(), "Sam").topicChecks;
    expect(report).toMatchObject({ subject: "Maths", topic: "Fractions", correct: 10 - wrong, total: 10 });
    expect(report.revisit).toEqual(missed.map((id) => C.units.find((u) => u.id === id)!.title));
  });

  it("brings the re-check of a missed lesson forward, and changes nothing else", () => {
    const sam = child();
    const learnt = sam.learn(FRACTIONS, 4);
    sam.clock.t = 2 * DAY;
    for (const unit of learnt) sam.log.append({ type: "stage_result", unit, stage: "revisit", outcome: "pass" }, sam.clock.now());
    sam.clock.t = 3 * DAY;
    const before = sam.mastery();
    sam.check(FRACTIONS, (item, n) => (item.unit === learnt[0] ? alwaysWrong : alwaysRight)(item, n));
    const after = sam.mastery();
    expect(before.get(learnt[0])!.nextReview).toBe(9 * DAY);
    expect(after.get(learnt[0])).toMatchObject({ state: "learnt", nextReview: 5 * DAY });
    for (const u of learnt.slice(1)) expect(after.get(u)).toEqual(before.get(u));
  });

  it("never puts a re-check back", () => {
    const sam = child();
    const learnt = sam.learn(FRACTIONS, 4);
    sam.clock.t = 1 * DAY;
    sam.check(FRACTIONS, alwaysWrong);
    for (const u of learnt) expect(sam.mastery().get(u)).toMatchObject({ state: "secure", nextReview: 2 * DAY });
  });

  it("leads on to practice when the child picks a lesson from the results", () => {
    const sam = child();
    const [unit] = sam.learn(FRACTIONS, 4);
    const gen = sam.startCheck(FRACTIONS);
    let res = gen.next();
    while (!res.done) {
      const step = res.value;
      const reply: StepResponse = step.kind === "item" ? { type: "answer", value: alwaysRight(step.item, 1), ms: 1 } : step.kind === "results" ? { type: "practise", unit } : { type: "continue" };
      res = gen.next(reply);
    }
    expect(res.value).toEqual({ practiseNext: unit });
    expect(sam.log.all().at(-1)).toMatchObject({ type: "session_ended" });
  });
});
