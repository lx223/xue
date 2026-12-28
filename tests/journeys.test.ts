// The journeys themselves (src/content/journeys), and what they change: the order of lessons, the screens around a
// lesson, whose turn it is, and the finale.
import { addJourneys, loadCatalog } from "../src/catalog";
import { loadJourneyFiles, THEMES } from "../src/content";
import { LINES } from "../src/core/buddy/lines";
import { SUBJECTS } from "../src/core/curriculum/ids";
import { MemoryEventLog } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import { currentJourney, placeOf, viewJourney } from "../src/core/journeys/journeys";
import type { Journey } from "../src/core/journeys/types";
import { journeyProblems, orderProblems } from "../src/core/journeys/validate";
import { GENERATOR_DEFS } from "../src/core/items/registry";
import { computeMastery } from "../src/core/learner/mastery";
import { rulesPicker } from "../src/core/planner/picker";
import { eligible, LESSONS_PER_TURN, takeTurns } from "../src/core/planner/planner";
import { topicsFor } from "../src/core/planner/topics";
import { runFinaleSession } from "../src/core/session/finale";
import { runSession } from "../src/core/session/session";
import type { Step } from "../src/core/stages/types";
import { DAY, FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { alwaysRight, alwaysWrong, drive, type Policy } from "./helpers";

/** Years in which every lesson is on a journey. Add a year here once it is finished. */
const FINISHED: string[] = [
  ...["MA.R", "MA.Y1", "MA.Y2", "MA.Y3", "MA.Y4", "MA.Y5", "MA.Y6"],
  ...["SC.R", "SC.Y1", "SC.Y2", "SC.Y3", "SC.Y4", "SC.Y5", "SC.Y6"],
];

const { curriculum: C, packs } = await loadCatalog(Object.keys(SUBJECTS)); // the packs have their own tests
const teachable = (u: string) => packs[u] !== undefined;
const PENCILS = C.journeys!.find((j) => j.id === "MA.Y2.tens-and-ones")!;
const units = PENCILS?.lessons.map((l) => l.unit);

describe("journeys", () => {
  it("have no problems, and every question in their finales can be answered", async () => {
    expect(addJourneys(await loadJourneyFiles(), C, packs, 25).rejected).toEqual([]);
  });

  it.each(FINISHED)("cover every lesson of %s", (folder) => {
    const without = C.units.filter((u) => `${u.subject}.${u.year}` === folder && teachable(u.id) && !placeOf(C, u.id));
    expect(without.map((u) => u.id)).toEqual([]);
  });

  it("are left out when something is wrong with them", () => {
    const ctx = { curriculum: C, packs, generators: GENERATOR_DEFS, samples: 5 };
    const problems = (change: (j: Journey) => void) => {
      const j = structuredClone(PENCILS);
      change(j);
      return journeyProblems(j, "MA.Y2", ctx).join("\n");
    };
    expect(problems(() => {})).toBe("");
    expect(problems((j) => (j.area = "ZZ"))).toMatch(/TOPIC_LABELS/);
    expect(problems((j) => delete j.lessons[1].link)).toMatch(/needs a link/);
    expect(problems((j) => (j.lessons.at(-1)!.next = "More!"))).toMatch(/last lesson has no next/);
    expect(problems((j) => (j.open = "Hi {item}"))).toMatch(/unknown slot/);
    expect(problems((j) => (j.finale.steps[0].unit = "MA.Y2.F.1.k1"))).toMatch(/isn't one of the lessons/);
    expect(problems((j) => (j.finale.steps[0].item!.params!.answer = "nope + 1"))).toMatch(/finale\.steps\[0\]/);
    expect(journeyProblems(PENCILS, "MA.Y3", ctx).join()).toMatch(/id must be/);

    const backwards = structuredClone(PENCILS);
    backwards.lessons.reverse();
    expect([...orderProblems([backwards], C).values()].flat().join()).toMatch(/which it builds on/);
    expect([...orderProblems([PENCILS, { ...PENCILS, id: "MA.Y2.again" }], C).values()].flat().join()).toMatch(/another journey too/);
  });
});

function child(subjects = ["MA"], seed = 1) {
  const log = new MemoryEventLog();
  const clock = new FixedClock(1);
  const scope = { year: "Y2", subjects };
  const deps = { curriculum: C, packs, log, clock, rng: makeRng(seed), picker: rulesPicker, lines: LINES, child: { name: "Sam", theme: THEMES.space }, scope };
  log.append({ type: "placement_done", year: "Y2", subjects: ["MA"], probed: 0, gaps: [] }, 1);
  const mastery = () => computeMastery(log.all(), C);
  return {
    log,
    clock,
    mastery,
    add: (...events: TutorEventBody[]) => events.forEach((e) => log.append(e, ++clock.t)),
    session: (chosen?: string, policy: Policy = alwaysRight) => drive(runSession({ ...deps, chosen }), policy),
    finale: (policy: Policy = alwaysRight) => drive(runFinaleSession(deps, PENCILS), policy),
    next: () => takeTurns(eligible(C, mastery(), clock.t, { teachable, scope }).learn, C, log.all(), { teachable, scope })[0]?.unit,
  };
}
const known = (unit: string): TutorEventBody[] => [
  { type: "lesson_started", unit, flow: "learn" },
  { type: "stage_result", unit, stage: "check", outcome: "known" },
];
const maps = (steps: Step[]) => steps.filter((s) => s.kind === "journey");
const items = (steps: Step[]) => steps.filter((s) => s.kind === "item");

describe("a lesson on a journey", () => {
  it("opens the journey once, and is taught in the journey's order", () => {
    const sam = child();
    const first = maps(sam.session().steps);
    expect(first.map((s) => s.line)).toEqual([PENCILS.open.replace("{name}", "Sam"), packs[units[0]].intro, PENCILS.lessons[0].next]);
    expect(first[0].view.lessons[0].state).toBe("now");
    expect(first[2].view).toMatchObject({ learnt: 1, finale: "locked" });

    const second = maps(sam.session().steps);
    expect(second.map((s) => s.line)).toEqual([PENCILS.lessons[1].link, PENCILS.lessons[1].next]);
    expect(second[0].view.lessons.map((l) => l.state).slice(0, 3)).toEqual(["learnt", "now", "ahead"]);
  });

  it("uses the lesson's own intro when the one before isn't learnt", () => {
    const sam = child();
    const lines = maps(sam.session(units[4]).steps).map((s) => s.line);
    expect(lines).toEqual([PENCILS.open.replace("{name}", "Sam"), packs[units[4]].intro, PENCILS.lessons[4].next]);
  });

  it("doesn't use the map to teach it again", () => {
    const sam = child();
    sam.add(...known(units[0]));
    expect(maps(sam.session(units[0]).steps)).toEqual([]);
  });

  it("gives no hint of the next one after a lesson that didn't go well", () => {
    const sam = child();
    expect(maps(sam.session(units[0], alwaysWrong).steps)).toHaveLength(2);
  });
});

describe("the finale", () => {
  it("is what Pip does next once every lesson is learnt, once", () => {
    const sam = child();
    sam.add({ type: "journey_started", journey: PENCILS.id }, ...units.slice(0, -1).flatMap(known));
    const last = maps(sam.session().steps);
    expect(last.at(-1)!.line).toContain(PENCILS.finale.title);
    expect(last.at(-1)!.view.finale).toBe("open");

    const { steps } = sam.session();
    const ends = steps.filter((s) => s.kind === "finale");
    expect(ends.map((s) => s.at)).toEqual(["start", "end"]);
    expect(items(steps).map((s) => s.item.unit)).toEqual(PENCILS.finale.steps.map((s) => s.unit));
    expect(items(steps).every((s) => s.stage === "finale" && s.story!.pieces.length === PENCILS.finale.steps.length)).toBe(true);
    expect(sam.log.all().some((e) => e.type === "journey_finished" && e.correct === e.total)).toBe(true);
    expect(sam.session().steps.some((s) => s.kind === "finale")).toBe(false);
  });

  it("isn't sprung on a child who learnt the lessons before there were journeys, but can be chosen", () => {
    const sam = child();
    sam.add(...units.flatMap(known));
    expect(sam.session().steps.some((s) => s.kind === "finale")).toBe(false);
    sam.finale();
    expect(viewJourney(C, PENCILS, sam.mastery(), sam.log.all()).finale).toBe("done");
  });

  it("gives a second try, gets to its end anyway, and only brings re-checks forward", () => {
    const sam = child();
    sam.add(...units.flatMap(known));
    sam.add(...units.map((unit): TutorEventBody => ({ type: "stage_result", unit, stage: "revisit", outcome: "pass" })));
    const { steps } = sam.finale(alwaysWrong);
    expect(items(steps)).toHaveLength(PENCILS.finale.steps.length * 2);
    expect(steps.at(-1)).toMatchObject({ kind: "finale", at: "end" });
    const missed = PENCILS.finale.steps[0].unit;
    expect(sam.mastery().get(missed)!.state).toBe("learnt");
    expect(sam.mastery().get(missed)!.nextReview! - sam.clock.t).toBeLessThanOrEqual(2 * DAY);
  });
});

describe("taking turns", () => {
  const subject = (u: string) => u.slice(0, 2);

  it("stays with a subject for a few lessons", () => {
    const sam = child(["MA", "EN"]);
    const taught: string[] = [];
    for (let i = 0; i < 4 * LESSONS_PER_TURN; i++) {
      const u = sam.next();
      taught.push(subject(u));
      sam.add(...known(u));
    }
    const maths = Array(LESSONS_PER_TURN).fill("MA");
    const english = Array(LESSONS_PER_TURN).fill("EN");
    expect(taught.slice(0, 9)).toEqual([...maths, ...english, ...maths]);
  });

  it("stays a little longer to finish a journey", () => {
    const sam = child(["MA", "EN"]);
    const [last, ...rest] = [...units].reverse();
    sam.add(...rest.reverse().slice(0, -LESSONS_PER_TURN).flatMap(known), { type: "lesson_started", unit: "EN.Y2.WR.1.k1", flow: "learn" });
    sam.add(...units.slice(-1 - LESSONS_PER_TURN, -1).flatMap(known));
    expect(sam.next()).toBe(last);
    sam.add(...known(last));
    expect(subject(sam.next())).toBe("EN");
  });

  it("carries on with the journey of a lesson the child chose", () => {
    const sam = child();
    sam.add(...known(units[0]));
    expect(sam.next()).toBe(units[1]);
    expect(currentJourney(C, sam.mastery(), sam.log.all(), "MA")!.journey).toBe(PENCILS);
    expect(currentJourney(C, sam.mastery(), sam.log.all(), "EN")).toBeUndefined();
  });
});

it("a topic lists its journeys, and its lessons are the journeys' lessons", () => {
  const sam = child();
  const numbers = topicsFor(C, sam.mastery(), { year: "Y2", subjects: ["MA"] }, teachable, 0).find((t) => t.id === "MA.NPV")!;
  expect(numbers.journeys[0].journey).toBe(PENCILS);
  expect(numbers.units.slice(0, units.length).map((u) => u.id)).toEqual(units);
  expect(numbers.next!.id).toBe(units[0]);
});
