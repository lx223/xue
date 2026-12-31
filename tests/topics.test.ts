// Choosing a topic and a lesson, on the real map and packs.
import { loadCatalog } from "../src/catalog";
import { THEMES } from "../src/content";
import { LINES } from "../src/core/buddy/lines";
import { MemoryEventLog } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import { computeMastery } from "../src/core/learner/mastery";
import { rulesPicker } from "../src/core/planner/picker";
import type { LearnerScope } from "../src/core/planner/scope";
import { TOPIC_LABELS, topicsFor } from "../src/core/planner/topics";
import { runSession } from "../src/core/session/session";
import { DAY, FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { alwaysRight, alwaysWrong, drive } from "./helpers";

const { curriculum: C, packs } = await loadCatalog(["MA"]);
const teachable = (u: string) => packs[u] !== undefined;
const scope = (year: string): LearnerScope => ({ year, subjects: ["MA"] });
const topics = (year: string, log = new MemoryEventLog()) => topicsFor(C, computeMastery(log.all(), C), scope(year), teachable, 0);

const FIRST = "MA.Y2.NPV.2.k1";
const LATER = "MA.Y2.NPV.2.k5"; // needs lessons before it

const logOf = (...events: TutorEventBody[]) => {
  const log = new MemoryEventLog();
  events.forEach((e, i) => log.append(e, i + 1));
  return log;
};
const known = (unit: string): TutorEventBody => ({ type: "stage_result", unit, stage: "check", outcome: "known" });

function choose(chosen: string, policy = alwaysRight, log = new MemoryEventLog(), at = 1000) {
  const child = { name: "Sam", theme: THEMES.space };
  const deps = { curriculum: C, packs, log, clock: new FixedClock(at), rng: makeRng(1), picker: rulesPicker, lines: LINES, child, scope: scope("Y2"), chosen };
  return { ...drive(runSession(deps), policy), log };
}

describe("topics", () => {
  it("every taught strand has a child-facing name", () => {
    const strands = new Set(C.units.filter((u) => teachable(u.id)).map((u) => `${u.subject}.${u.strand}`));
    expect([...strands].filter((s) => !TOPIC_LABELS[s])).toEqual([]);
  });

  it.each(["R", "Y1", "Y2", "Y3", "Y4", "Y5", "Y6"])("%s: every taught lesson of the year is in exactly one topic", (year) => {
    const listed = topics(year).flatMap((t) => t.units.map((u) => u.id));
    expect([...listed].sort()).toEqual(C.units.filter((u) => u.year === year && teachable(u.id)).map((u) => u.id).sort());
    const titles = topics(year).map((t) => t.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("a year with no lessons yet offers the nearest earlier year", () => {
    expect(topics("Y9").map((t) => t.id)).toEqual(topics("Y6").map((t) => t.id));
  });

  it("counts what is learnt and moves on to the next lesson", () => {
    const numbers = (log?: MemoryEventLog) => topics("Y2", log).find((t) => t.id === "MA.NPV")!;
    const before = numbers();
    expect(before.learnt).toBe(0);
    const after = numbers(logOf(known(before.next!.id)));
    expect(after.learnt).toBe(1);
    expect(after.next!.id).not.toBe(before.next!.id);
    expect(numbers(logOf(...before.units.map((u) => known(u.id)))).next).toBeUndefined();
  });
});

describe("a subject the child opened", () => {
  it("has the quick check first in maths, and then a lesson Pip picks there", () => {
    const child = { name: "Sam", theme: THEMES.space };
    const log = new MemoryEventLog();
    const all = { ...scope("Y2"), subjects: ["MA", "EN", "SC"] };
    const deps = { curriculum: C, packs, log, clock: new FixedClock(1000), rng: makeRng(1), picker: rulesPicker, lines: LINES, child, scope: all, subject: "MA" };
    const { steps, result } = drive(runSession(deps), alwaysRight);
    expect(steps.some((s) => s.kind === "item" && s.stage === "placement")).toBe(true);
    expect(log.all().find((e) => e.type === "placement_done")).toMatchObject({ subjects: ["MA"] });
    expect(result.learnt).toMatch(/^MA\.Y2\./);
  });
});

describe("a chosen lesson", () => {
  it("starts without placement, and leaves placement for when Pip picks", () => {
    const { steps, result, log } = choose(LATER);
    expect(steps.some((s) => s.kind === "item" && s.stage === "placement")).toBe(false);
    expect(result).toMatchObject({ learnt: LATER, result: "known" });
    expect(log.all().some((e) => e.type === "placement_done")).toBe(false);
  });

  it("is taught even when the warm-up goes badly, instead of sending the child back", () => {
    const { steps, log } = choose(LATER, alwaysWrong);
    expect(steps.some((s) => s.kind === "episode" && s.unit.id === LATER)).toBe(true);
    expect(log.all().some((e) => e.type === "stage_result" && e.outcome === "step_back")).toBe(false);
  });

  it("can be one they already know: practised again, with its mastery and re-check date unchanged", () => {
    const log = logOf(known(FIRST));
    const before = computeMastery(log.all(), C).get(FIRST);
    const { steps, result } = choose(FIRST, alwaysRight, log);
    expect(steps.filter((s) => s.kind === "item").every((s) => s.kind === "item" && s.stage === "practise")).toBe(true);
    expect(result.result).toBe("done");
    expect(computeMastery(log.all(), C).get(FIRST)).toEqual({ ...before, taughtAt: 1000 });
  });

  it("still starts with a re-check that is due", () => {
    const { result } = choose(LATER, alwaysRight, logOf(known(FIRST)), 3 * DAY);
    expect(result).toMatchObject({ reviewed: [FIRST], learnt: LATER });
  });
});
