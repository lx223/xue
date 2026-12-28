// The storylines themselves (src/content/storylines), and how Pip carries on with one that the child has started.
import { addStorylines, loadCatalog } from "../src/catalog";
import { loadStorylineFiles, THEMES } from "../src/content";
import { LINES } from "../src/core/buddy/lines";
import { SUBJECTS } from "../src/core/curriculum/ids";
import { MemoryEventLog } from "../src/core/events/store";
import type { TutorEventBody } from "../src/core/events/types";
import { GENERATOR_DEFS } from "../src/core/items/registry";
import { currentJourney, viewJourney } from "../src/core/journeys/journeys";
import { nextChapter, storylineOn, storylinesFor } from "../src/core/journeys/storylines";
import type { Storyline } from "../src/core/journeys/types";
import { storylineProblems } from "../src/core/journeys/validate";
import { computeMastery } from "../src/core/learner/mastery";
import { rulesPicker } from "../src/core/planner/picker";
import { eligible, takeTurns } from "../src/core/planner/planner";
import { runFinaleSession } from "../src/core/session/finale";
import { runSession } from "../src/core/session/session";
import type { Step } from "../src/core/stages/types";
import { FixedClock } from "../src/core/util/clock";
import { makeRng } from "../src/core/util/rng";
import { alwaysRight, alwaysWrong, drive, type Policy } from "./helpers";

const ALL = Object.keys(SUBJECTS);
const CORE = ["MA", "EN", "SC", "CO"];
const { curriculum: C, packs } = await loadCatalog(ALL);
const files = await loadStorylineFiles();
const PERCY = C.storylines!.find((x) => x.id === "ST.Y2.penguin-in-the-post")!;
const units = PERCY?.lessons.map((l) => l.unit);
const subjects = (story: Storyline) => new Set(story.lessons.map((l) => l.unit.slice(0, 2)));

describe("storylines", () => {
  it("have no problems, and every question in their finales can be answered", () => {
    expect(addStorylines(files, C, packs, ALL, 25).rejected).toEqual([]);
  });

  it.each(["R", "Y1", "Y2", "Y3", "Y4", "Y5", "Y6"])("%s has one, and it mixes maths, English, science and computing", (year) => {
    const stories = storylinesFor(C, { year, subjects: CORE });
    expect(stories.length).toBeGreaterThan(0);
    for (const story of stories) expect([...subjects(story)].sort()).toEqual([...CORE].sort());
  });

  it("are offered in the child's own year, when every subject in the story is switched on", () => {
    const ids = (year: string, on: string[]) => storylinesFor(C, { year, subjects: on }).map((x) => x.id);
    expect(ids("Y2", CORE)).toEqual([PERCY.id]);
    expect(ids("Y2", ["MA", "EN", "SC"])).toEqual([]);
    expect(ids("Y3", CORE)).not.toContain(PERCY.id);
  });

  it("are left out, without a fuss, when one of their subjects isn't loaded", () => {
    expect(addStorylines(files, C, packs, ["MA", "SC"])).toMatchObject({ curriculum: { storylines: [] }, rejected: [] });
  });

  it("are left out when something is wrong with them", () => {
    const ctx = { curriculum: C, packs, generators: GENERATOR_DEFS, samples: 5 };
    const problems = (change: (x: Storyline) => void, year = "Y2") => {
      const story = structuredClone(PERCY);
      change(story);
      return storylineProblems(story, year, ctx).join("\n");
    };
    expect(problems(() => {})).toBe("");
    expect(problems((x) => (x.id = "SC.Y2.penguin-in-the-post"))).toMatch(/id must be ST\.Y2/);
    expect(problems(() => {}, "Y3")).toMatch(/id must be ST\.Y3/);
    expect(problems((x) => (x.lessons[0].unit = "SC.Y3.LGT.1.k1"))).toMatch(/not a Y2 lesson/);
    expect(problems((x) => (x.lessons[0].wins.line = "Well done, {pet}!"))).toMatch(/unknown slot/);
    expect(problems((x) => (x.lessons[0].wins.at = [120, 50]))).toMatch(/wins\.at/);
    expect(problems((x) => delete (x.lessons[1] as Partial<(typeof x.lessons)[number]>).wins)).toMatch(/wins/);
    expect(problems((x) => (x.scene = "moon" as "mars"))).toMatch(/scene/);
    expect(problems((x) => (x.finale.steps[0].unit = "MA.Y2.F.1.k1"))).toMatch(/isn't one of the lessons/);
    expect(problems((x) => (x.lessons = x.lessons.filter((l) => l.unit.startsWith("SC"))))).toMatch(/lessons/);

    const [torch, shadows] = C.storylines!.find((x) => x.id.startsWith("ST.Y3."))!.lessons;
    expect(problems((x) => ([x.lessons[1].unit, x.lessons[2].unit] = [shadows.unit, torch.unit]))).toMatch(/has to come before it in the story/);
  });
});

function child(on = CORE, seed = 1) {
  const log = new MemoryEventLog();
  const clock = new FixedClock(1);
  const scope = { year: "Y2", subjects: on };
  const deps = { curriculum: C, packs, log, clock, rng: makeRng(seed), picker: rulesPicker, lines: LINES, child: { name: "Sam", theme: THEMES.space }, scope };
  log.append({ type: "placement_done", year: "Y2", subjects: CORE, probed: 0, gaps: [] }, 1);
  const mastery = () => computeMastery(log.all(), C);
  return {
    log,
    mastery,
    add: (...events: TutorEventBody[]) => events.forEach((e) => log.append(e, ++clock.t)),
    /** A session. With a storyline the child tapped it, and otherwise Pip picks. */
    session: (storyline?: Storyline, policy: Policy = alwaysRight) => drive(runSession({ ...deps, storyline }), policy),
    finale: () => drive(runFinaleSession(deps, PERCY), alwaysRight),
    on: () => storylineOn(C, mastery(), log.all(), scope),
    planned: () => {
      const inPlay = { teachable: (u: string) => packs[u] !== undefined, scope };
      return takeTurns(eligible(C, mastery(), clock.t, inPlay).learn, C, log.all(), inPlay)[0]?.unit;
    },
  };
}
const known = (unit: string, storyline?: string): TutorEventBody[] => [
  { type: "lesson_started", unit, flow: "learn", ...(storyline ? { storyline } : {}) },
  { type: "stage_result", unit, stage: "check", outcome: "known" },
  { type: "lesson_ended", unit, result: "known" },
];
const begin = (chapters: number): TutorEventBody[] => [{ type: "journey_started", journey: PERCY.id }, ...units.slice(0, chapters).flatMap((u) => known(u, PERCY.id))];
const maps = (steps: Step[]) => steps.filter((s) => s.kind === "journey");
const items = (steps: Step[]) => steps.filter((s) => s.kind === "item");
const name = (text: string) => text.replace("{name}", "Sam");

describe("a storyline the child has started", () => {
  it("opens once, then each chapter follows from the last and wins something for the picture", () => {
    const sam = child();
    const first = sam.session(PERCY);
    expect(first.result.learnt).toBe(units[0]);
    expect(maps(first.steps).map((s) => s.line)).toEqual([name(PERCY.open), packs[units[0]].intro, `${PERCY.lessons[0].wins.line} ${PERCY.lessons[0].next}`]);
    expect(maps(first.steps).map((s) => s.won)).toEqual([undefined, undefined, units[0]]);

    const second = sam.session(PERCY);
    expect(second.result.learnt).toBe(units[1]);
    expect(maps(second.steps).map((s) => s.line)).toEqual([PERCY.lessons[1].link, `${PERCY.lessons[1].wins.line} ${PERCY.lessons[1].next}`]);
    expect(maps(second.steps).at(-1)!.view.lessons.map((l) => l.state).slice(0, 3)).toEqual(["learnt", "learnt", "now"]);
    expect(sam.log.all().filter((e) => e.type === "lesson_started").map((e) => e.storyline)).toEqual([PERCY.id, PERCY.id]);
  });

  it("is what Pip carries on with, but never what Pip begins", () => {
    const sam = child();
    expect(sam.on()).toBeUndefined();
    expect(sam.session().steps.filter((s) => s.kind === "journey" && s.view.journey.id === PERCY.id)).toEqual([]);

    sam.session(PERCY);
    const { steps, result } = sam.session();
    expect(result.learnt).toBe(units[1]);
    expect(steps[0]).toMatchObject({ kind: "say", mood: "wave" }); // Pip picked, so says hello
  });

  it("waits for something else after a chapter that didn't go well", () => {
    const sam = child();
    sam.session(PERCY);
    sam.session(PERCY, alwaysWrong);
    expect(nextChapter(PERCY, sam.mastery())).toBe(units[1]);
    expect(sam.on()).toBeUndefined();
    sam.add(...known("MA.Y2.NPV.2.k1"));
    expect(sam.on()).toBe(PERCY);
  });

  it("skips what the child has learnt somewhere else, and still shows it in the picture", () => {
    const sam = child();
    sam.add(...known(units[1]));
    const { steps } = sam.session(PERCY);
    expect(maps(steps).at(-1)!.line).toMatch(new RegExp(`^${PERCY.lessons[0].wins.line.replace(/[?.]/g, "\\$&")} .+`));
    expect(maps(steps).at(-1)!.view.learnt).toBe(2);
    expect(sam.session(PERCY).result.learnt).toBe(units[2]);
  });

  it("ends with its finale, once", () => {
    const sam = child();
    sam.add(...begin(units.length - 1));
    expect(maps(sam.session().steps).at(-1)!.line).toContain(PERCY.finale.title);

    const { steps } = sam.session();
    const ends = steps.filter((s) => s.kind === "finale");
    expect(ends.map((s) => [s.at, s.view?.journey.id])).toEqual([["start", PERCY.id], ["end", PERCY.id]]);
    expect(items(steps).map((s) => s.item.unit)).toEqual(PERCY.finale.steps.map((s) => s.unit));
    expect(viewJourney(C, PERCY, sam.mastery(), sam.log.all()).finale).toBe("done");
    expect(sam.on()).toBeUndefined();
    expect(sam.session().steps.some((s) => s.kind === "finale")).toBe(false);
    expect(sam.finale().steps.at(-1)).toMatchObject({ kind: "finale", at: "end" }); // the child can choose to do it again
  });

  it("stops when one of its subjects is switched off", () => {
    const sam = child(["MA", "SC"]);
    sam.add(...begin(2));
    expect(sam.on()).toBeUndefined();
  });

  it("doesn't change whose turn it is, or which journey the child is on", () => {
    const [sam, ada] = [child(), child()];
    const maths = C.journeys!.find((j) => j.id === "MA.Y2.tens-and-ones")!;
    for (const c of [sam, ada]) c.add(...known(maths.lessons[0].unit));
    sam.add(...begin(1));
    expect(sam.planned()).toBe(ada.planned());
    expect(currentJourney(C, sam.mastery(), sam.log.all(), "MA")!.journey).toBe(maths);
    expect(currentJourney(C, sam.mastery(), sam.log.all(), "SC")).toBeUndefined();
  });
});
