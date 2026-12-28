// Placement quick check and year-qualified scheduling, on the real knowledge-point map.
// Packs for units outside Y2 place value are clones of the place-value packs (only the engine is under test).
import { loadCatalog } from "../src/catalog";
import aliases from "../src/curriculum/aliases.json";
import type { ContentPack } from "../src/core/content/types";
import { LINES } from "../src/core/buddy/lines";
import { findUnit } from "../src/core/curriculum/graph";
import { yearRank } from "../src/core/curriculum/ids";
import { MemoryEventLog } from "../src/core/events/store";
import type { TutorEvent } from "../src/core/events/types";
import { computeMastery } from "../src/core/learner/mastery";
import { rulesPicker } from "../src/core/planner/picker";
import { eligible } from "../src/core/planner/planner";
import { unitRankFor, type LearnerScope } from "../src/core/planner/scope";
import { entryUnits, PLACEMENT_MAX_ITEMS } from "../src/core/session/placement";
import { runSession } from "../src/core/session/session";
import { FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { THEMES } from "../src/content";
import { alwaysRight, alwaysWrong, drive } from "./helpers";

const cat = await loadCatalog(["MA", "EN", "SC"]);
const C = cat.curriculum;
const legacy = Object.values(aliases);
const K1 = "MA.Y2.NPV.2.k1";
const Y1_PREREQ = "MA.Y1.NPV.4.k5"; // the map's prerequisite of K1
const Y1_OTHER = "MA.Y1.NPV.1.k1"; // a Y1 unit that isn't on K1's path
const Y7 = "MA.Y7.NUM.1.k1";
const EN2 = "EN.Y2.SPK.1.k1";
const clone = (unit: string, from = K1): ContentPack => ({ ...cat.packs[from], unit });
const PACKS: Record<string, ContentPack> = {
  ...Object.fromEntries(legacy.map((id) => [id, cat.packs[id]])),
  [Y1_PREREQ]: clone(Y1_PREREQ),
  [Y1_OTHER]: clone(Y1_OTHER),
  [Y7]: clone(Y7),
  [EN2]: clone(EN2),
};
const teachable = (id: string) => PACKS[id] !== undefined;
const Y2_MATHS: LearnerScope = { year: "Y2", subjects: ["MA"] };
const learnable = (events: TutorEvent[], scope?: LearnerScope) =>
  eligible(C, computeMastery(events, C), 0, { teachable, scope }).learn.map((c) => c.unit);
let n = 0;
const ev = (body: Record<string, unknown>) => ({ id: `e${n++}`, at: n, ...body }) as TutorEvent;
const known = (unit: string) => ev({ type: "stage_result", unit, stage: "check", outcome: "known" });
const placed = (scope: LearnerScope, gaps: string[] = []) => ev({ type: "placement_done", year: scope.year, subjects: scope.subjects, probed: 1, gaps });

function depsFor(scope: LearnerScope, log: MemoryEventLog, seed = 1) {
  return {
    curriculum: C,
    packs: PACKS,
    log,
    clock: new FixedClock(1000),
    rng: makeRng(seed),
    picker: rulesPicker,
    lines: LINES,
    child: { name: "Sam", theme: THEMES.space },
    scope,
  };
}

function session(scope: LearnerScope, policy = alwaysRight, log = new MemoryEventLog(), seed = 1) {
  return { ...drive(runSession(depsFor(scope, log, seed)), policy), log };
}

describe("year-qualified scheduling", () => {
  it("a Y2 child gets Y2 maths: not earlier years (assumed known), not Y7, not English", () => {
    expect(learnable([], Y2_MATHS)).toEqual([K1]);
    // Without a scope the planner would start at the lowest year with content (the old behaviour).
    expect(findUnit(C, learnable([])[0])!.year).toBe("Y1");
  });

  it("later years open only once everything taught up to them is secure", () => {
    const allY2 = legacy.map(known);
    expect(learnable(allY2.slice(0, 5), Y2_MATHS)).not.toContain(Y7);
    expect(learnable(allY2, Y2_MATHS)).toEqual([Y7]); // Y3–Y6 have no content, so the next taught year is Y7
  });

  it("English stays hidden until it is switched on", () => {
    expect(learnable([], { year: "Y2", subjects: ["MA", "EN"] })).toEqual([K1, EN2]);
  });

  it("a gap below the child's year is offered first; a step back from Y2 marks an assumed-known Y1 unit as a gap", () => {
    expect(learnable([ev({ type: "placement_result", unit: Y1_PREREQ, outcome: "gap" })], Y2_MATHS)).toEqual([Y1_PREREQ]); // K1 waits for it
    const stepBack = ev({ type: "stage_result", unit: K1, stage: "check", outcome: "step_back", stepBackTo: [Y1_PREREQ] });
    expect(learnable([stepBack], Y2_MATHS)).toEqual([Y1_PREREQ]);
  });

  it("a year that reuses another year's knowledge points (EN Y13 = Y12) counts them at the child's year", () => {
    const y12 = findUnit(C, "EN.Y12.RC.1.k1")!;
    expect(unitRankFor(C, y12, "Y13")).toBe(13);
    expect(unitRankFor(C, y12, "Y12")).toBe(12);
  });
});

describe("nothing right on the opening questions", () => {
  // K1 builds on a lesson from the year before.
  const start = (scope: LearnerScope, ...before: TutorEvent[]) => session(scope, alwaysWrong, new MemoryEventLog([placed(Y2_MATHS), ...before]));
  const results = (log: MemoryEventLog) => log.all().flatMap((e) => (e.type === "lesson_ended" ? [[e.unit, e.result]] : []));

  it("goes back to an earlier lesson that Pip only assumed the child knew", () => {
    const { log } = start(Y2_MATHS);
    expect(results(log)).toEqual([[K1, "step_back"]]);
    expect(learnable(log.all(), Y2_MATHS)[0]).toBe(Y1_PREREQ);
  });

  it("teaches the lesson if the child has learnt that earlier one in Pip, which still counts as learnt", () => {
    const { log } = start(Y2_MATHS, known(Y1_PREREQ));
    expect(results(log)).toEqual([[K1, "struggling"]]);
    expect(computeMastery(log.all(), C).get(Y1_PREREQ)!.state).toBe("secure");
  });

  it("teaches the lesson if the earlier one is in a subject the child isn't learning in Pip", () => {
    const science = "SC.Y3.WS.3.k1"; // builds on a maths lesson about reading scales
    const log = new MemoryEventLog();
    const deps = { ...depsFor({ year: "Y3", subjects: ["SC"] }, log), packs: { [science]: clone(science), "MA.Y3.M.1.k11": clone("MA.Y3.M.1.k11") } };
    drive(runSession(deps), alwaysWrong);
    expect(results(log)).toEqual([[science, "struggling"]]);
  });
});

describe("placement quick check", () => {
  it("starts at the year's entry points", () => {
    expect(entryUnits(C, Y2_MATHS, teachable).map((u) => u.id)).toEqual([K1]);
    // A year with no content yet: nothing to probe in primary school, the nearest earlier year after it.
    expect(entryUnits(C, { year: "Y5", subjects: ["MA"] }, teachable)).toEqual([]);
    expect(entryUnits(C, { year: "Y8", subjects: ["MA"] }, teachable).map((u) => u.id)).toEqual([Y7]);
  });

  it("all right: no gaps, stops early, then teaches the child's year", () => {
    const { steps, result, log } = session(Y2_MATHS, alwaysRight);
    const probes = steps.filter((s) => s.kind === "item" && s.stage === "placement");
    expect(probes).toHaveLength(1);
    expect(log.all().find((e) => e.type === "placement_done")).toMatchObject({ year: "Y2", gaps: [] });
    expect(result.learnt).toBe(K1);
  });

  it("wrong at the year: steps back into Y1 prerequisites, finds the gap, and teaches it first", () => {
    const { steps, result, log } = session(Y2_MATHS, alwaysWrong);
    const probed = steps.filter((s) => s.kind === "item" && s.stage === "placement").map((s) => (s.kind === "item" ? s.item.unit : ""));
    expect(probed).toEqual([K1, Y1_PREREQ]);
    expect(probed.length).toBeLessThanOrEqual(PLACEMENT_MAX_ITEMS);
    expect(log.all().find((e) => e.type === "placement_done")).toMatchObject({ gaps: [Y1_PREREQ] });
    expect(result.learnt).toBe(Y1_PREREQ);
  });

  it.each([
    ["at the start", 0],
    ["part-way", 1],
  ])("can be skipped %s: goes on to a lesson, and isn't offered again", (_, answered) => {
    const log = new MemoryEventLog();
    const gen = runSession(depsFor(Y2_MATHS, log));
    let res = gen.next();
    let asked = 0;
    let offered = 0;
    while (!res.done) {
      const s = res.value;
      if (s.canSkip) offered++;
      if (s.canSkip && (s.kind === "say" ? answered === 0 : s.kind === "item" && asked === answered)) res = gen.next({ type: "skip_warmup" });
      else if (s.kind === "item") {
        if (s.stage === "placement") asked++;
        res = gen.next({ type: "answer", value: (s.stage === "placement" ? alwaysWrong : alwaysRight)(s.item, s.attempt), ms: 1 });
      } else res = gen.next(s.kind === "episode" ? { type: "episode_done", yourTurns: [] } : { type: "continue" });
    }
    expect(offered).toBe(answered === 0 ? 1 : 4); // the hello, a question, what Pip says to the answer, the next question
    expect(log.all().find((e) => e.type === "placement_done")).toMatchObject({ probed: answered, skipped: true });
    expect(res.value.learnt).toBe(K1);
    expect(session(Y2_MATHS, alwaysRight, log, 2).steps.some((s) => s.canSkip)).toBe(false);
  });

  it("runs once per school year, and again if the year changes", () => {
    const log = new MemoryEventLog();
    session(Y2_MATHS, alwaysRight, log);
    const again = session(Y2_MATHS, alwaysRight, log, 2);
    expect(again.steps.some((s) => s.kind === "item" && s.stage === "placement")).toBe(false);
    const y3 = session({ year: "Y3", subjects: ["MA"] }, alwaysRight, log, 3);
    expect(y3.log.all().filter((e) => e.type === "placement_done")).toHaveLength(2);
  });

  it("a Y2 child is never served Y7 content, even after placement and several sessions", () => {
    const log = new MemoryEventLog();
    log.append(placed(Y2_MATHS), 1);
    for (let i = 0; i < 4; i++) {
      const { result } = session(Y2_MATHS, alwaysWrong, log, 10 + i);
      if (result.learnt) expect(yearRank(findUnit(C, result.learnt)!.year)).toBeLessThanOrEqual(yearRank("Y2"));
    }
  });
});
