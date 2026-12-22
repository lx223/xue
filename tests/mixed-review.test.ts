// The mixed review: which re-checks are asked, what a miss does, and whether re-checks keep up over months.
import { loadCatalog } from "../src/catalog";
import { THEMES } from "../src/content";
import { LINES } from "../src/core/buddy/lines";
import { MemoryEventLog } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import { computeMastery } from "../src/core/learner/mastery";
import { eligible } from "../src/core/planner/planner";
import { rulesPicker } from "../src/core/planner/picker";
import { runSession } from "../src/core/session/session";
import type { Step } from "../src/core/stages/types";
import { DAY, FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { alwaysRight, alwaysWrong, drive, type Policy } from "./helpers";

const { curriculum: C, packs } = await loadCatalog(["MA"]);
const teachable = (u: string) => packs[u] !== undefined;
const scope = { year: "Y3", subjects: ["MA"] };
const UNITS = C.units.filter((u) => u.year === "Y3" && teachable(u.id)).slice(0, 8).map((u) => u.id);

const result = (unit: string, stage: "check" | "teach" | "quiz" | "revisit", outcome: string): TutorEventBody => ({ type: "stage_result", unit, stage, outcome });

/** A child past the quick check, with a clock that tests move. */
function child(seed = 1) {
  const log = new MemoryEventLog([{ type: "placement_done", year: "Y3", subjects: ["MA"], probed: 0, gaps: [], id: "p", at: 0 }]);
  const clock = new FixedClock(0);
  const rng = makeRng(seed);
  const deps = { curriculum: C, packs, log, clock, rng, picker: rulesPicker, lines: LINES, child: { name: "Sam", theme: THEMES.space }, scope };
  const at = (day: number, ...events: TutorEventBody[]) => events.forEach((e) => log.append(e, day * DAY));
  const mastery = () => computeMastery(log.all(), C);
  return {
    at,
    rng,
    clock,
    mastery,
    session: (policy: Policy) => drive(runSession(deps), policy),
    due: () => eligible(C, mastery(), clock.now(), { teachable, scope }).reviews.map((r) => r.unit),
  };
}

type ItemStep = Extract<Step, { kind: "item" }>;
const reviewItems = (steps: Step[]) => steps.filter((s): s is ItemStep => s.kind === "item" && s.stage === "revisit").map((s) => s.item);

describe("mixed review", () => {
  it("asks one question from each of the six most overdue units, and leaves the rest for next time", () => {
    const sam = child();
    const oldestFirst = [...UNITS].reverse(); // the opposite of curriculum order
    oldestFirst.forEach((u, day) => sam.at(day, result(u, "check", "known")));
    sam.clock.t = 20 * DAY;
    expect(sam.due()).toEqual(oldestFirst);

    const { steps, result: summary } = sam.session(alwaysRight);
    expect(summary.reviewed).toEqual(oldestFirst.slice(0, 6));
    const asked = reviewItems(steps).map((i) => i.unit);
    expect([...asked].sort()).toEqual(oldestFirst.slice(0, 6).sort());
    expect(asked).not.toEqual(oldestFirst.slice(0, 6)); // mixed, not in due order
    expect(sam.due()).toEqual(oldestFirst.slice(6));
  });

  it("one slip is explained, followed by another question, and doesn't count as forgetting", () => {
    const sam = child();
    sam.at(0, result(UNITS[0], "check", "known"));
    sam.clock.t = 3 * DAY;
    let asked = 0;
    const { steps } = sam.session((item, attempt) => (asked++ === 0 ? alwaysWrong : alwaysRight)(item, attempt));

    const [first, second, ...more] = reviewItems(steps);
    expect(more).toEqual([]);
    expect(second.unit).toBe(first.unit);
    expect([second.prompt, second.widget]).not.toEqual([first.prompt, first.widget]);
    const missed = steps.find((s) => s.kind === "feedback");
    expect(missed).toMatchObject({ correct: false, line: expect.stringContaining(first.explain) });
    expect(sam.mastery().get(UNITS[0])).toMatchObject({ state: "learnt", nextReview: 10 * DAY });
  });

  it("two misses send the unit back to be taught again", () => {
    const sam = child();
    sam.at(0, result(UNITS[0], "check", "known"));
    sam.clock.t = 3 * DAY;
    expect(reviewItems(sam.session(alwaysWrong).steps)).toHaveLength(2);
    expect(sam.mastery().get(UNITS[0])!.state).toBe("needs_review");
  });

  it("after forgetting and relearning, the gaps start again from the shortest", () => {
    const sam = child();
    const u = UNITS[0];
    const next = () => sam.mastery().get(u)!.nextReview! / DAY;
    sam.at(0, result(u, "quiz", "pass"));
    sam.at(2, result(u, "revisit", "pass"));
    sam.at(9, result(u, "revisit", "pass"));
    expect(next()).toBe(30);
    sam.at(30, result(u, "revisit", "fail"));
    sam.at(31, result(u, "teach", "done"), result(u, "quiz", "pass"));
    expect(next()).toBe(33);
    sam.at(33, result(u, "revisit", "pass"));
    expect(next()).toBe(40);
  });

  it("keeps up with a child who learns something new every weekday for half a school year", () => {
    const sam = child(7);
    const mostlyRight: Policy = (item, attempt) => (sam.rng.next() < 0.9 ? alwaysRight : alwaysWrong)(item, attempt);
    for (let day = 0; day < 26 * 7; day++) {
      sam.clock.t = (day + 1) * DAY;
      if (day % 7 < 5) sam.session(mostlyRight);
    }
    const learnt = [...sam.mastery().values()].filter((m) => m.securedAt);
    const neverChecked = learnt.filter((m) => !m.lastRevisitAt && m.nextReview! < sam.clock.now());
    expect(learnt.length).toBeGreaterThan(100);
    expect(neverChecked.length).toBeLessThanOrEqual(3);
    expect(sam.due().length).toBeLessThanOrEqual(12); // two sessions' worth
  }, 30_000);
});
