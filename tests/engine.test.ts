import { THEMES } from "../src/content";
import { loadCatalog } from "../src/catalog";
import aliases from "../src/curriculum/aliases.json";
import { LINES } from "../src/core/buddy/lines";
import { findUnit } from "../src/core/curriculum/graph";
import { MemoryEventLog } from "../src/core/events/store";
import { computeMastery } from "../src/core/learner/mastery";
import { parentReport } from "../src/core/parent/summary";
import { eligible } from "../src/core/planner/planner";
import { rulesPicker, validatePlan } from "../src/core/planner/picker";
import { runSession } from "../src/core/session/session";
import { DAY, FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { alwaysRight, alwaysWrong, drive, type Policy } from "./helpers";

const T0 = Date.UTC(2026, 10, 2, 16, 0); // a Monday afternoon

// Behaviour tests for the original six place-value units: maths curriculum, only their packs (so new content
// packs added by authors don't change which unit a new child meets in these tests).
const cat = await loadCatalog(["MA"]);
const CURRICULUM = cat.curriculum;
const PACKS = Object.fromEntries(Object.values(aliases).map((id) => [id, cat.packs[id]]));

// Expectations come from the data, not hard-coded ids: the first unit a new child meets, and the one it unlocks.
const teachable = (u: string) => PACKS[u] !== undefined;
const fresh = eligible(CURRICULUM, computeMastery([], CURRICULUM), T0, { teachable });
const FIRST = fresh.learn[0].unit;
const ROOTS = fresh.learn.map((c) => c.unit);
const UNLOCKED_BY_FIRST = CURRICULUM.units
  .filter((u) => teachable(u.id) && u.prereqs.length > 0 && u.prereqs.every((p) => p === FIRST))
  .sort((a, b) => a.order - b.order)[0]?.id;
// The original Y2 unit ids still resolve (aliases), so these behaviour tests keep testing the same content.
const LEGACY_FIRST = findUnit(CURRICULUM, "NPV.2-u1")!.id;

function setup() {
  const log = new MemoryEventLog();
  const clock = new FixedClock(T0);
  const deps = (seed: number) => ({
    curriculum: CURRICULUM,
    packs: PACKS,
    log,
    clock,
    rng: makeRng(seed),
    picker: rulesPicker,
    lines: LINES,
    child: { name: "Sam", theme: THEMES.dinosaurs },
    reward: { goal: 3, text: "a trip to the park" },
  });
  const session = (policy: Policy, seed = 1) => drive(runSession(deps(seed)), policy);
  const mastery = () => computeMastery(log.all(), CURRICULUM);
  return { log, clock, session, mastery };
}

describe("planner", () => {
  it("starts a new child on the root units (taught, no unmet prereqs), with no reviews", () => {
    const m = computeMastery([], CURRICULUM);
    const e = eligible(CURRICULUM, m, T0, { teachable });
    expect(e.reviews).toEqual([]);
    expect(e.learn.map((c) => c.unit)).toEqual(ROOTS);
    for (const u of ROOTS) expect(CURRICULUM.units.find((x) => x.id === u)!.prereqs.filter(teachable)).toEqual([]);
    expect(FIRST).toBe(LEGACY_FIRST); // today's data: making tens (was NPV.2-u1)
  });

  it("rejects a picker plan outside the eligible set", () => {
    const e = eligible(CURRICULUM, computeMastery([], CURRICULUM), T0, { teachable });
    const locked = CURRICULUM.units.find((u) => teachable(u.id) && !ROOTS.includes(u.id))!.id;
    expect(validatePlan({ reviews: [], main: { unit: locked, flow: "learn", reason: "x" }, options: [] }, e)).toBe(false);
    expect(validatePlan(rulesPicker.plan(e), e)).toBe(true);
  });
});

describe("a full learning journey", () => {
  it("a child who already knows it skips teaching (check → known → secure)", () => {
    const { session, mastery } = setup();
    const { steps, result } = session(alwaysRight);
    expect(result.learnt).toBe(FIRST);
    expect(result.result).toBe("known");
    expect(steps.some((s) => s.kind === "episode")).toBe(false);
    expect(mastery().get(FIRST)!.state).toBe("secure");
  });

  it("secure → re-check due after 2 days → learnt; next unit unlocked meanwhile", () => {
    const { session, mastery, clock } = setup();
    session(alwaysRight); // u1 known
    const m1 = mastery();
    const next = eligible(CURRICULUM, m1, clock.now(), { teachable }).learn.map((c) => c.unit);
    expect(next).toContain(UNLOCKED_BY_FIRST);
    expect(next).not.toContain(FIRST);
    expect(eligible(CURRICULUM, m1, clock.now(), { teachable }).reviews).toEqual([]);

    clock.advance(2 * DAY + 1);
    const e = eligible(CURRICULUM, mastery(), clock.now(), { teachable });
    expect(e.reviews.map((r) => r.unit)).toEqual([FIRST]);

    const { result } = session(alwaysRight, 2);
    expect(result.reviewed).toEqual([FIRST]);
    const m = mastery();
    expect(m.get(FIRST)!.state).toBe("learnt");
    expect(m.get(FIRST)!.nextReview).toBe(m.get(FIRST)!.lastRevisitAt! + 7 * DAY);
  });

  it("a child who gets everything wrong: taught, re-taught once, flagged, never marked secure", () => {
    const { session, mastery, log } = setup();
    const { steps, result } = session(alwaysWrong);
    expect(result.result).toBe("struggling");
    const episodes = steps.filter((s) => s.kind === "episode");
    expect(episodes).toHaveLength(2); // teach + reteach
    expect(episodes[1].kind === "episode" && episodes[1].reteach).toBe(true);
    expect(mastery().get(FIRST)!.state).toBe("learning");
    expect(log.all().some((e) => e.type === "flagged_for_parent")).toBe(true);
  });

  it("forgetting at the re-check sends the unit back for relearning, before new units", () => {
    const { session, mastery, clock } = setup();
    session(alwaysRight); // u1 secure
    clock.advance(2 * DAY + 1);
    // re-check: wrong on everything (only the review runs wrong; main unit also wrong but that's fine)
    session(alwaysWrong, 3);
    const m = mastery();
    expect(m.get(FIRST)!.state).toBe("needs_review");
    const e = eligible(CURRICULUM, m, clock.now(), { teachable });
    expect(e.learn[0]).toMatchObject({ unit: FIRST, flow: "relearn" });
    // u2 is blocked again until u1 is secure
    expect(e.learn.map((c) => c.unit)).not.toContain(UNLOCKED_BY_FIRST);
  });

  it("every feedback after a wrong answer says something specific (never empty)", () => {
    const { session } = setup();
    const { steps } = session(alwaysWrong);
    const feedback = steps.filter((s) => s.kind === "feedback" && !s.correct);
    expect(feedback.length).toBeGreaterThan(0);
    for (const f of feedback) if (f.kind === "feedback") expect(f.line.trim().length).toBeGreaterThan(5);
  });

  it("a right answer gets a few words that don't repeat it", () => {
    const { session } = setup();
    const { steps } = session(alwaysRight);
    const items = steps.filter((s) => s.kind === "item");
    const fb = steps.filter((s) => s.kind === "feedback" && s.correct);
    expect(fb.length).toBe(items.length);
    for (const [i, f] of fb.entries()) {
      const item = items[i];
      if (f.kind !== "feedback" || item.kind !== "item") continue;
      expect(f.line).not.toContain(item.item.answerText);
      expect(f.line.length).toBeLessThan(20); // it fills the screen
    }
  });
});

describe("parent report", () => {
  it("shows the retention proof after a passed re-check", () => {
    const { session, clock, log } = setup();
    session(alwaysRight);
    clock.advance(2 * DAY + 1);
    session(alwaysRight, 2);
    const r = parentReport(log.all(), CURRICULUM, PACKS, clock.now(), "Sam");
    const u1 = r.units.find((u) => u.unit === FIRST)!;
    expect(u1.state).toBe("learnt");
    expect(u1.stillKnew).toBe(true);
    expect(r.weeklyNote).toContain("Still remembered days later");
    expect(r.sessionsThisWeek).toBe(2);
  });

  it("lists hard spots from misconceptions", () => {
    const { session, clock, log } = setup();
    const swapper: Policy = (item) => {
      const a = item.answer;
      return typeof a === "object" && "tens" in a ? { tens: a.ones, ones: a.tens } : alwaysWrong(item, 1);
    };
    session(swapper);
    const r = parentReport(log.all(), CURRICULUM, PACKS, clock.now(), "Sam");
    expect(r.hardSpots[0]?.misconception).toBe("swap_tens_ones");
    expect(r.units.find((u) => u.unit === FIRST)!.flagged).toBe(true);
  });
});
